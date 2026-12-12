-- Coffee joins dairy, eggs and poultry: cafés order coffee and milk.
-- The checks below were declared inline in 0002, so Postgres named them <table>_<column>_check.

alter table public.inquiries drop constraint if exists inquiries_categories_check;
alter table public.inquiries add constraint inquiries_categories_check check (categories <@ array['coffee','dairy','eggs','poultry']);

alter table public.inquiries drop constraint if exists inquiries_product_check;
alter table public.inquiries add constraint inquiries_product_check check (product in ('coffee','dairy','eggs','poultry'));

alter table public.order_items drop constraint if exists order_items_category_check;
alter table public.order_items add constraint order_items_category_check check (category in ('coffee','dairy','eggs','poultry'));

alter table public.replenishments drop constraint if exists replenishments_category_check;
alter table public.replenishments add constraint replenishments_category_check check (category in ('coffee','dairy','eggs','poultry'));

alter table public.events drop constraint if exists events_product_check;
alter table public.events add constraint events_product_check check (product in ('coffee','dairy','eggs','poultry'));
