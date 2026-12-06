-- Car service log. The work done on a car and its extra track sessions ride the team ledger, the same append-only model
-- as team money: every device inserts entries with its own uuid, an edit is a 'void' of the old entry plus a new one.
--   kind 'svc' : {kind: 'work', car, item (service-plan item id or null), what, date, where, by, note, race, exp, next}
--                or {kind: 'sess', car, date, km, hrs, note}  (a test day or track day: adds to the car's counters)
-- Same permissions as an expense: any member adds, as themselves; a void comes from whoever added it, or the owner /
-- pit wall (ledger_guard already covers that for every kind). The service plan itself lives on the car in teams.doc.

alter table public.ledger drop constraint ledger_kind_check;
alter table public.ledger add constraint ledger_kind_check check (kind in ('exp', 'pay', 'rule', 'void', 'svc'));
