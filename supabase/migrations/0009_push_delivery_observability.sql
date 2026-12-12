begin;

alter table public.notification_deliveries
  drop constraint if exists notification_deliveries_kind_valid;
alter table public.notification_deliveries
  add constraint notification_deliveries_kind_valid
  check (kind in ('task_deadline', 'daily_planning', 'test_notification'));

alter table public.notification_deliveries
  add column if not exists browser_received_at timestamptz,
  add column if not exists notification_displayed_at timestamptz,
  add column if not exists notification_display_error text;

alter table public.notification_deliveries
  add constraint notification_display_error_safe
  check (notification_display_error is null or notification_display_error = 'show_notification_failed');

commit;
