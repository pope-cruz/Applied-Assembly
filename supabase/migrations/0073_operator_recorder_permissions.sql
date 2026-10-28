-- Run the recorder with its owner's table access. Only service_role and the
-- database owner may execute it; browser roles remain denied. This also works
-- on installations without Supabase's default service_role table grants.
alter function ops.record_workspace_activity(timestamptz) security definer;
