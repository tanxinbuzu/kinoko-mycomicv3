var SITE = "https://mycomic.com";
var USER_AGENT = "Mozilla/5.0 (Linux; Android 4.4; Nexus 5 Build/KRT16M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/85.0.4183.102 Mobile Safari/537.36";
var HTML_HEADERS = { "User-Agent": USER_AGENT, "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.7", "Referer": "https://mycomic.com/cn" };
function cleanText(s) { return String(s || "").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&#039;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g," ").trim(); }
function absUrl(u) { u = String(u || "").replace(/&amp;/g,"&").trim(); if (/^https?:/i.test(u)) return u; if (u.indexOf("//") === 0) return "https:"+u; if (u.charAt(0)==="/") return SITE+u; return SITE+"/"+u; }
function parseList(html) { var out=[], seen={}; var re=/<a\b[^>]*href=["']([^"']*\/cn\/comics\/(\d+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/ig, m; while((m=re.exec(html))!==null){ var link=absUrl(m[1]); if(seen[link]) continue; var title=cleanText(m[3]); if(!title || /^第/.test(title)){ var near=cleanText(html.substr(re.lastIndex,300)); var parts=near.split(/\s+/); title=parts[0]||("MyComic #"+m[2]); } out.push({title:title, subtitle:link, link:link, key:link}); seen[link]=true; if(out.length>=50) break;} return out; }
async function fetchText(url) { var res = await fetch(url, { headers: HTML_HEADERS }); return await res.text(); }
class SearchController extends Controller {
  load() { this.data = { list: [], focus: false, hints: [], text: "", loading: false, hasMore: false }; }
  onTextChange(text) { this.data.text = text; }
  async onTextSubmit(text) {
    if (!text) return;
    this.key = text; this.page = 0;
    this.setState(() => { this.data.loading = true; this.data.list = []; });
    try {
      var url = "https://mycomic.com/cn/comics?keyword=" + encodeURIComponent(text) + "&page=1";
      var html = await fetchText(url);
      var items = parseList(html);
      this.setState(() => { this.data.list = items; this.data.loading = false; this.data.hasMore = false; });
      if (items.length === 0) { try { showToast("搜索无结果或解析为空"); } catch (_) {} }
    } catch (e) { try { showToast(String(e)); } catch (_) {}; this.setState(() => { this.data.loading = false; }); }
  }
  async onPressed(index) { await this.navigateTo("book", { data: this.data.list[index] }); }
}
module.exports = SearchController;
