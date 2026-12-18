# Geography CSV format (for `npm run import:geo`)

Put the files you have in one folder (all optional, any subset). First row = headers (exactly these names).
Parents are matched by `*_lgd_code` OR by names (`state_name`, `district_name`, `city_name`).

| File | Headers |
|---|---|
| states.csv | `lgd_code,name` (matches the 36 existing states/UTs; only fills in the LGD code) |
| districts.csv | `lgd_code,name,state_lgd_code,state_name` (give one of the two state columns) |
| cities.csv | `lgd_code,name,type,district_lgd_code,state_name,district_name,latitude,longitude` (type: metro, city, town, village; default city) |
| localities.csv | `name,city_lgd_code,state_name,district_name,city_name,latitude,longitude` |
| pincodes.csv | `pincode,district_lgd_code,state_name,district_name` |

Run: `npm run import:geo -- --dir ./data/geo` (dry run, writes nothing) then add `--apply`, then `--apply --publish` when happy.
Nothing is ever deleted or renamed; existing rows only get missing LGD codes / coordinates filled in.
