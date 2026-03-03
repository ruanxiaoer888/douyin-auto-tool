// Content Script 入口 - 消息路由
window.__dyAuto = window.__dyAuto || {};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type !== 'EXECUTE_TASK') return;

  const { CommentScanner, AutoComment, MessageCenter, SessionGuard } = window.__dyAuto;

  // 重置会话计数
  SessionGuard.reset();

  switch (msg.task) {
    case 'smart_message':
      CommentScanner.run(msg.payload);
      break;
    case 'smart_comment':
      AutoComment.run(msg.payload);
      break;
    case 'smart_interact':
      MessageCenter.run(msg.payload);
      break;
  }

  sendResponse({ received: true });
  return true;
});

// 通知background：content script已就绪
chrome.runtime.sendMessage({ type: 'CONTENT_READY' }).catch(() => {});
