const { getSupabase, cors } = require('./_supabase');

function normalizeLinks(b) {
  // Accept either a `links` array of {url,label} or the legacy
  // linkUrl/linkLabel single-link fields. Returns a cleaned array
  // (empty entries dropped, non-string trimmed).
  if (Array.isArray(b.links)) {
    return b.links
      .map(l => ({
        url: (l && l.url ? String(l.url) : '').trim(),
        label: (l && l.label ? String(l.label) : '').trim()
      }))
      .filter(l => l.url);
  }
  if (b.linkUrl) {
    return [{ url: String(b.linkUrl).trim(), label: String(b.linkLabel || '').trim() }];
  }
  return [];
}

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const supabase = getSupabase();
  const id = req.query.id;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });

    const result = data.map(a => {
      const links = Array.isArray(a.links) && a.links.length
        ? a.links
        : (a.link_url ? [{ url: a.link_url, label: a.link_label || '' }] : []);
      return {
        id: a.id,
        title: a.title,
        content: a.content,
        links,
        linkUrl: (links[0] && links[0].url) || null,
        linkLabel: (links[0] && links[0].label) || null,
        postedBy: a.posted_by,
        createdAt: a.created_at,
        acknowledgments: a.acknowledgments || {},
        resolvedAt: a.resolved_at || null,
        resolvedBy: a.resolved_by || null
      };
    });

    return res.status(200).json(result);
  }

  if (req.method === 'POST') {
    const b = req.body;
    const links = normalizeLinks(b);
    const { error } = await supabase.from('announcements').insert({
      id: b.id,
      title: b.title,
      content: b.content,
      links,
      link_url: (links[0] && links[0].url) || null,
      link_label: (links[0] && links[0].label) || null,
      posted_by: b.postedBy,
      acknowledgments: b.acknowledgments || {}
    });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({ ok: true });
  }

  if (req.method === 'PUT') {
    if (!id) return res.status(400).json({ error: 'Missing id' });
    const b = req.body;
    const updates = {};
    if (b.title !== undefined) updates.title = b.title;
    if (b.content !== undefined) updates.content = b.content;
    if (b.links !== undefined || b.linkUrl !== undefined) {
      const links = normalizeLinks(b);
      updates.links = links;
      updates.link_url = (links[0] && links[0].url) || null;
      updates.link_label = (links[0] && links[0].label) || null;
    }
    if (b.postedBy !== undefined) updates.posted_by = b.postedBy;
    if (b.acknowledgments !== undefined) updates.acknowledgments = b.acknowledgments;
    if (b.resolvedAt !== undefined) updates.resolved_at = b.resolvedAt;
    if (b.resolvedBy !== undefined) updates.resolved_by = b.resolvedBy;

    const { error } = await supabase.from('announcements').update(updates).eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    if (!id) return res.status(400).json({ error: 'Missing id' });
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
