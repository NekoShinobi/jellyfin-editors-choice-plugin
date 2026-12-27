// @ts-check
// The banner markup and stylesheet (banner.html, banner.css), inserted as one string.

import bannerHtml from "./banner.html";
import bannerCss from "./banner.css";

export const container = "\n" + bannerHtml + "\n<style>\n" + bannerCss + "</style>\n";
