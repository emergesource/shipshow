-- Add share_token to summaries for public link sharing
alter table summaries add column if not exists share_token uuid not null default gen_random_uuid();
create unique index if not exists idx_summaries_share_token on summaries(share_token);

-- Add sent_at to messages for email delivery tracking
alter table messages add column if not exists sent_at timestamptz;

-- RPC function for public share page — bypasses RLS, uses share_token as the credential
create or replace function get_shared_summary(p_share_token uuid)
returns json
language plpgsql
security definer
as $$
declare
  result json;
begin
  select json_build_object(
    'id', s.id,
    'text', s.text,
    'period_start', s.period_start,
    'period_end', s.period_end,
    'created_at', s.created_at,
    'project_name', p.name,
    'audience_name', a.name,
    'messages', coalesce(
      (
        select json_agg(json_build_object(
          'id', m.id,
          'text', m.text,
          'channel_name', c.name,
          'character_limit', c.character_limit
        ) order by c.name)
        from messages m
        join channels c on m.channel_id = c.id
        where m.summary_id = s.id
      ),
      '[]'::json
    )
  )
  into result
  from summaries s
  join projects p on s.project_id = p.id
  join audiences a on s.audience_id = a.id
  where s.share_token = p_share_token;

  return result;
end;
$$;

grant execute on function get_shared_summary(uuid) to anon, authenticated;

-- Update handle_new_user to auto-create Client audience on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, name, subscription_status, subscription_plan, summaries_used_this_period, period_start)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.email),
    'free',
    'free',
    0,
    now()
  );

  insert into public.audiences (user_id, name, description, is_system_template, system_template_id)
  values (
    new.id,
    'Client',
    'External stakeholder interested in project progress, deliverables, and outcomes',
    true,
    'client'
  );

  return new;
end;
$$;
