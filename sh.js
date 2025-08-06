import got from "got";
import fs from "fs/promises";
import { search_regex, traverse_obj } from '@antonthomzz/traverse_obj';

const _normalize = new RegExp(`(?:https?:\\/\\/
(?:[\\w-]+\\.)?(?:facebook\\.com|fb\\.watch)\\/
   (?:[^#]*?!\\/)?
   (?:
      (?:
         permalink\\.php|video\\/video\\.php|photo\\.php|
         video\\.php|video\\/embed|story\\.php|watch(?:\\/live)?\\/?
      )
      \\?(?:[^#]*?)(?:v|r|video_id|story_fbid)=|
      (?:[^\\/]+)\\/(?:v|r)\\/|
      [^\\/]+\\/videos\\/(?:[^\\/]+\\/)?|
      [^\\/]+\\/posts\\/|
      events\\/(?:[^\\/]+\\/)?|
      groups\\/[^\\/]+\\/(?:permalink|posts)\\/(?:[\\da-f]+\\/)?|
      watchparty\\/
   )|facebook:
)(?<id>pfbid[A-Za-z0-9]+|[\\w-]+)`.replace(/\s+/g, ''),'i');

async function Facebook(link) {
   const list_url = Array.isArray(link) ? link : [link];
   const FORMATS_MAP = {
      browser_native_hd_url: 'hd_native',
      browser_native_sd_url: 'sd_native'
   };
   for (const url of list_url) {
      const getUri = _normalize.test(url) ? url : process.exit(1);
      const res = await got(getUri, {
         headers: {
            "User-Agent": "Anton (https://github.com/AntonThomz)",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-us,en;q=0.5",
            "Sec-Fetch-Mode": "navigate",
            "Content-Type": "application/x-www-form-urlencoded",
         }
      }).text();
      const json = await search_regex('data-sjs>({.*?ScheduledServerJS.*?})<\\/script>', res);
      const fmt = await json.traverse_obj('require>...>videoDeliveryLegacyFields');
      for (const [key, format_id] of Object.entries(FORMATS_MAP)) {
         if (fmt[key]) {
            const uri = fmt[key]
            const buffer = await got(uri).buffer();
            await fs.writeFile(`${format_id || 'facebook'}.mp4`, buffer);
            return uri;
         }
      }
   }
}

Facebook('https://www.facebook.com/share/r/1FyK68MEp8/');