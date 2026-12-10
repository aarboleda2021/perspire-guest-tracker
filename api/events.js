const { getSupabase, cors } = require('./_supabase');

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const supabase = getSupabase();
  const id = req.query.id;

  if (req.method === 'GET') {
    // Supabase enforces a server-side 1000-row cap (PostgREST max_rows)
    // that a client-side range() can't override. The events table doubles
    // as a log store for CSV upload history, pending-member flags, and
    // dismissed-member records, so it grows well past 1000. Page through
    // explicitly until we've pulled everything.
    const pageSize = 1000;
    let data = [];
    for (let from = 0; from < 50000; from += pageSize) {
      const { data: page, error } = await supabase
        .from('events')
        .select('*')
        .order('start_date', { ascending: true })
        .range(from, from + pageSize - 1);
      if (error) return res.status(500).json({ error: error.message });
      data = data.concat(page || []);
      if (!page || page.length < pageSize) break;
    }

    const result = data.map(e => ({
      id: e.id,
      title: e.title,
      eventType: e.event_type,
      startDate: e.start_date,
      endDate: e.end_date,
      timeRange: e.time_range || '',
      description: e.description,
      volunteerNeeded: e.volunteer_needed,
      assignedStaff: e.assigned_staff,
      assignedStaff2: e.assigned_staff_2 || null,
      volunteersCount: (e.volunteers_count ?? 1),
      createdBy: e.created_by,
      createdAt: e.created_at
    }));

    return res.status(200).json(result);
  }

  if (req.method === 'POST') {
    const b = req.body;
    const { error } = await supabase.from('events').insert({
      id: b.id,
      title: b.title,
      event_type: b.eventType,
      start_date: b.startDate,
      end_date: b.endDate || null,
      time_range: b.timeRange || null,
      description: b.description || '',
      volunteer_needed: b.volunteerNeeded || false,
      assigned_staff: b.assignedStaff || null,
      assigned_staff_2: b.assignedStaff2 || null,
      volunteers_count: (b.volunteersCount ?? 1),
      created_by: b.createdBy || null
    });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({ ok: true });
  }

  if (req.method === 'PUT') {
    if (!id) return res.status(400).json({ error: 'Missing id' });
    const b = req.body;
    const updates = {};
    if (b.title !== undefined) updates.title = b.title;
    if (b.eventType !== undefined) updates.event_type = b.eventType;
    if (b.startDate !== undefined) updates.start_date = b.startDate;
    if (b.endDate !== undefined) updates.end_date = b.endDate;
    if (b.timeRange !== undefined) updates.time_range = b.timeRange;
    if (b.description !== undefined) updates.description = b.description;
    if (b.volunteerNeeded !== undefined) updates.volunteer_needed = b.volunteerNeeded;
    if (b.assignedStaff !== undefined) updates.assigned_staff = b.assignedStaff;
    if (b.assignedStaff2 !== undefined) updates.assigned_staff_2 = b.assignedStaff2;
    if (b.volunteersCount !== undefined) updates.volunteers_count = b.volunteersCount;

    const { error } = await supabase.from('events').update(updates).eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    if (!id) return res.status(400).json({ error: 'Missing id' });
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
