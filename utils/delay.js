// 随机延迟与防风控模块
window.__dyAuto = window.__dyAuto || {};

// 随机延迟
function randomDelay(min = 3000, max = 8000) {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
}

// 操作频率限制器
const RateLimiter = {
  counters: {},

  canProceed(action, maxPerHour = 30) {
    const now = Date.now();
    if (!this.counters[action] || now > this.counters[action].resetTime) {
      this.counters[action] = { count: 0, resetTime: now + 3600000 };
    }
    return this.counters[action].count < maxPerHour;
  },

  record(action) {
    if (this.counters[action]) {
      this.counters[action].count++;
    }
  }
};

// 会话级操作计数
const SessionGuard = {
  counts: { message: 0, comment: 0, follow: 0 },

  check(type, limit = 20) {
    return this.counts[type] < limit;
  },

  increment(type) {
    this.counts[type] = (this.counts[type] || 0) + 1;
  },

  reset() {
    this.counts = { message: 0, comment: 0, follow: 0 };
  }
};

window.__dyAuto.randomDelay = randomDelay;
window.__dyAuto.RateLimiter = RateLimiter;
window.__dyAuto.SessionGuard = SessionGuard;
