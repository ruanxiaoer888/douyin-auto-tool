// Background Service Worker - 任务调度与状态管理

const taskState = {
  currentTask: null,
  isRunning: false,
  progress: { done: 0, total: 0, finished: false },
  tabId: null
};

// 监听消息
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  switch (msg.type) {
    case 'TASK_START':
      startTask(msg.task, msg.payload);
      sendResponse({ ok: true });
      break;
    case 'TASK_STOP':
      stopTask();
      sendResponse({ ok: true });
      break;
    case 'TASK_STATUS':
      sendResponse({ ...taskState });
      break;
    case 'TASK_PROGRESS':
      taskState.progress = msg.payload;
      if (msg.payload.finished) {
        taskState.isRunning = false;
        taskState.currentTask = null;
      }
      break;
    case 'LOG':
      // 日志由content script直接写入storage，这里仅做中转通知
      break;
    case 'CONTENT_READY':
      // content script就绪通知
      break;
  }
  return true;
});

async function findOrCreateDouyinTab() {
  const tabs = await chrome.tabs.query({ url: 'https://www.douyin.com/*' });
  if (tabs.length > 0) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    return tabs[0];
  }
  return await chrome.tabs.create({ url: 'https://www.douyin.com', active: true });
}

async function startTask(taskName, config) {
  taskState.currentTask = taskName;
  taskState.isRunning = true;
  taskState.progress = { done: 0, total: 0, finished: false };

  try {
    const tab = await findOrCreateDouyinTab();
    taskState.tabId = tab.id;

    // 等待页面加载完成后发送指令
    const sendExecuteTask = () => {
      chrome.tabs.sendMessage(tab.id, {
        type: 'EXECUTE_TASK',
        task: taskName,
        payload: config
      }).catch(() => {
        // content script可能还没准备好，延迟重试一次
        setTimeout(() => {
          chrome.tabs.sendMessage(tab.id, {
            type: 'EXECUTE_TASK',
            task: taskName,
            payload: config
          }).catch(() => {});
        }, 2000);
      });
    };

    // 检查tab是否已加载完成
    if (tab.status === 'complete') {
      sendExecuteTask();
    } else {
      chrome.tabs.onUpdated.addListener(function listener(tabId, info) {
        if (tabId === tab.id && info.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(listener);
          setTimeout(sendExecuteTask, 1000);
        }
      });
    }
  } catch (e) {
    taskState.isRunning = false;
    taskState.currentTask = null;
  }
}

function stopTask() {
  taskState.isRunning = false;
  taskState.currentTask = null;
  taskState.progress = { done: 0, total: 0, finished: true };
}
