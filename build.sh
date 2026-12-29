#!/usr/bin/env bash
set -eu
sed -n '12p;15,19p;26,27p;36,46p;81,90p' base.css > client/style.css; cat design.css narrow.css social.css journey.css library.css community.css footer.css collections.css interactions.css works.css cv.css >> client/style.css;node build.mjs
node motion.mjs
node tunnel.mjs
node worker/build.mjs
node publish.mjs
