// DOM操作工具模块
window.__dyAuto = window.__dyAuto || {};

// 集中管理所有CSS选择器（抖音更新DOM时只改这里）
const SELECTORS = {
  // 搜索相关
  searchInput: '[data-e2e="searchbar-input"] input, #search-content-input',
  searchButton: '[data-e2e="searchbar-button"], button[aria-label="搜索"]',
  videoList: '[data-e2e="scroll-list"]',
  videoItem: '[data-e2e="scroll-list"] > div',
  videoLink: 'a[href*="/video/"]',

  // 评论区
  commentList: '[data-e2e="comment-list"]',
  commentItem: '[data-e2e="comment-item"]',
  commentText: '[data-e2e="comment-content"]',
  commentUser: '[data-e2e="comment-username"]',
  commentInput: '[data-e2e="comment-input"]',
  commentSubmit: '[data-e2e="comment-submit"]',

  // 私信
  messageButton: '[data-e2e="message-btn"]',
  messageInput: '[data-e2e="message-input"] textarea, [class*="message"] textarea',
  messageSend: '[data-e2e="message-send"]',

  // 消息中心
  conversationList: '[data-e2e="conversation-list"] > div',
  chatMessages: '[data-e2e="chat-message"]',

  // 用户相关
  followButton: '[data-e2e="follow-btn"]',
  userPostList: '[data-e2e="user-post-list"]',
  userVideoLink: '[data-e2e="user-post-list"] a[href*="/video/"]',
  userLink: 'a[href*="/user/"]',
};

const DomUtils = {
  // 等待元素出现（MutationObserver + 超时）
  waitForElement(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const el = document.querySelector(selector);
      if (el) return resolve(el);

      const observer = new MutationObserver(() => {
        const el = document.querySelector(selector);
        if (el) {
          observer.disconnect();
          resolve(el);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`元素 ${selector} 在 ${timeout}ms 内未找到`));
      }, timeout);
    });
  },

  // 模拟真人点击（完整鼠标事件链）
  simulateClick(element) {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const opts = { bubbles: true, cancelable: true, clientX: x, clientY: y };

    element.dispatchEvent(new MouseEvent('mouseover', opts));
    element.dispatchEvent(new MouseEvent('mousedown', opts));
    element.dispatchEvent(new MouseEvent('mouseup', opts));
    element.dispatchEvent(new MouseEvent('click', opts));
  },

  // 模拟真人输入（逐字 + React受控组件兼容）
  async simulateInput(element, text) {
    element.focus();
    element.dispatchEvent(new Event('focus', { bubbles: true }));

    // 清空
    const nativeSetter =
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set ||
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;

    if (nativeSetter) {
      nativeSetter.call(element, '');
    } else {
      element.value = '';
    }
    element.dispatchEvent(new Event('input', { bubbles: true }));

    // 逐字输入
    for (const char of text) {
      const current = element.value || '';
      if (nativeSetter) {
        nativeSetter.call(element, current + char);
      } else {
        element.value = current + char;
      }
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      await window.__dyAuto.randomDelay(50, 150);
    }
  },

  // 滚动加载更多
  async scrollToLoadMore(container, maxScrolls = 5) {
    if (!container) return;
    let prevHeight = 0;
    for (let i = 0; i < maxScrolls; i++) {
      container.scrollTop = container.scrollHeight;
      await window.__dyAuto.randomDelay(1500, 2500);
      if (container.scrollHeight === prevHeight) break;
      prevHeight = container.scrollHeight;
    }
  },

  // 通过文本内容查找元素
  findByText(text, tag = '*') {
    const xpath = `//${tag}[contains(text(), '${text}')]`;
    return document.evaluate(xpath, document, null,
      XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
  },

  // 滚动元素到可视区域
  scrollIntoView(element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },

  // 检查任务是否被停止
  async isTaskStopped() {
    return new Promise(resolve => {
      chrome.runtime.sendMessage({ type: 'TASK_STATUS' }, response => {
        resolve(!response || !response.isRunning);
      });
    });
  }
};

window.__dyAuto.SELECTORS = SELECTORS;
window.__dyAuto.DomUtils = DomUtils;
