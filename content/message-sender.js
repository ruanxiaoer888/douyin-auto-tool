// 私信发送模块
window.__dyAuto = window.__dyAuto || {};

const MessageSender = {
  async sendToUser(userUrl, message) {
    const { DomUtils, SELECTORS, randomDelay, Logger } = window.__dyAuto;

    try {
      // 导航到用户主页
      window.location.href = userUrl;
      await randomDelay(2000, 4000);

      // 点击私信按钮
      const msgBtn = await DomUtils.waitForElement(SELECTORS.messageButton, 8000);
      DomUtils.simulateClick(msgBtn);
      await randomDelay(1500, 3000);

      // 等待私信输入框
      const input = await DomUtils.waitForElement(SELECTORS.messageInput, 8000);
      await DomUtils.simulateInput(input, message);
      await randomDelay(500, 1000);

      // 发送
      const sendBtn = document.querySelector(SELECTORS.messageSend);
      if (sendBtn) {
        DomUtils.simulateClick(sendBtn);
      } else {
        // 尝试按Enter发送
        input.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true
        }));
      }

      await randomDelay(1000, 2000);
      return true;
    } catch (e) {
      await Logger.log('send_message', `私信失败: ${e.message}`, 'fail');
      return false;
    }
  }
};

window.__dyAuto.MessageSender = MessageSender;
