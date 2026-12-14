# Data dictionary

| Record | Identity and meaning | Visibility |
| --- | --- | --- |
| Club | Stable slug, bilingual names and aliases, region, country, league, year, stadium and fact source. Unknown fields remain null. | Approved facts are public |
| Crest | Stable variant ID, parent club, era, file, rights and source evidence. | Only approved artwork is public |
| Profile | Auth UUID, unique username, random friend code. | Owner, limited discovery via RPC |
| Review | Owner and event UUID, variant, time, direction, result, hints and independent recall evidence. | Owner only |
| Card | ts-fsrs schedule, stability in days, review count and successful independent checks. | Derived per account on device |
| Friendship | Sender and recipient UUIDs, pending or accepted. | Participants |
| Room | UUID, kind, creator, start and expiry, optional opponent and league filter. | Members |
| Round | Room, ordinal, question and answer. | Answer is private |
| Attempt | One answer per player and round, timestamp and server points. | Restricted |
| Notification | Recipient, type, event data and read state. | Recipient |
| Push subscription | Device endpoint and public encryption material. | Subscriber and delivery worker |

Dates on the wire are UTC. The learner's calendar day controls daily goals. Personal XP is independent of trusted competitive points.
