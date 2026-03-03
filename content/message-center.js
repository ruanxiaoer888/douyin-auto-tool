// 功能3：智能消息互动 - 消息中心补发
window.__dyAuto = window.__dyAuto || {};

const MessageCenter = {
  async run(config) {
    const { DomUtils, SELECTORS, randomDelay, Logger, SessionGuard } = window.__dyAuto;
    const { messageText, maxPerSession } = config;
    let sentCount = 0;

    // 1. 导航到消息中心
    window.location.href = 'https://www.douyin.com/message';
    await randomDelay(3000, 5000);

    // 2. 点击"全部"标签（如果有）
    const allTab = DomUtils.findByText('全部', 'span') || DomUtils.findByText('全部', 'div');
    if (allTab) {
      DomUtils.simulateClick(allTab);
      await randomDelay(1500, 2500);
    }

    // 3. 获取会话列表
    await randomDelay(1000, 2000);
    let conversations = document.querySelectorAll(SELECTORS.conversationList);

    // 滚动加载更多会话
    const listContainer = conversations[0]?.parentElement;
    if (listContainer) {
      await DomUtils.scrollToLoadMore(listContainer, 5);
      conversations = document.querySelectorAll(SELECTORS.conversationList);
    }

    // 4. 遍历每个会话
    for (const conv of conversations) {
      if (sentCount >= maxPerSession || await DomUtils.isTaskStopped()) break;

      try {
        // 点击进入会话
        DomUtils.simulateClick(conv);
        await randomDelay(1500, 2500);

        // 5. 检查是否已发送过目标消息
        const chatMessages = document.querySelectorAll(SELECTORS.chatMessages);
        let alreadySent = false;

        for (const msg of chatMessages) {
          const text = msg.textContent?.trim() || '';
          if (text.includes(messageText)) {
            alreadySent = true;
            break;
          }
        }

        if (alreadySent) {
          await Logger.log('send_message', '该用户已发送过目标消息，跳过', 'skip');
          continue;
        }

        // 6. 发送消息
        const input = await DomUtils.waitForElement(SELECTORS.messageInput, 5000);
        await DomUtils.simulateInput(input, messageText);
        await randomDelay(500, 1000);

        const sendBtn = document.querySelector(SELECTORS.messageSend);
        if (sendBtn) {
          DomUtils.simulateClick(sendBtn);
        } else {
          input.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true
          }));
        }

        await randomDelay(1000, 2000);
        SessionGuard.increment('message');
        sentCount++;
        await Logger.log('send_message', `补发消息成功: "${messageText}"`);

      } catch (e) {
        await Logger.log('send_message', `消息互动失败: ${e.message}`, 'fail');
      }

      await randomDelay();
    }

    chrome.runtime.sendMessage({
      type: 'TASK_PROGRESS',
      payload: { done: sentCount, total: sentCount, finished: true }
    }).catch(() => {});
  }
};

window.__dyAuto.MessageCenter = MessageCenter;
