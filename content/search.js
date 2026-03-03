// 搜索页操作模块
window.__dyAuto = window.__dyAuto || {};

const Search = {
  // 搜索视频（功能1用）
  async searchVideos(keyword) {
    window.location.href = `https://www.douyin.com/search/${encodeURIComponent(keyword)}?type=video`;
    await window.__dyAuto.DomUtils.waitForElement(window.__dyAuto.SELECTORS.videoList, 15000);
    await window.__dyAuto.randomDelay(2000, 4000);
  },

  // 获取视频链接列表
  getVideoLinks() {
    const links = document.querySelectorAll(
      window.__dyAuto.SELECTORS.videoList + ' ' + window.__dyAuto.SELECTORS.videoLink
    );
    const seen = new Set();
    const results = [];
    links.forEach(a => {
      const url = a.href;
      if (!seen.has(url)) {
        seen.add(url);
        results.push({ url, title: a.textContent?.trim() || '' });
      }
    });
    return results;
  },

  // 搜索用户（功能2用）
  async searchUsers(keyword) {
    window.location.href = `https://www.douyin.com/search/${encodeURIComponent(keyword)}?type=user`;
    await window.__dyAuto.DomUtils.waitForElement(window.__dyAuto.SELECTORS.videoList, 15000);
    await window.__dyAuto.randomDelay(2000, 4000);
  },

  // 获取用户链接列表
  getUserLinks() {
    const links = document.querySelectorAll(window.__dyAuto.SELECTORS.userLink);
    const seen = new Set();
    const results = [];
    links.forEach(a => {
      const url = a.href;
      if (url.includes('/user/') && !seen.has(url)) {
        seen.add(url);
        results.push({ url, name: a.textContent?.trim() || '' });
      }
    });
    return results;
  }
};

window.__dyAuto.Search = Search;
