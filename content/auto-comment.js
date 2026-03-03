// 功能2：智能留痕引流 - 自动评论/关注
window.__dyAuto = window.__dyAuto || {};

const AutoComment = {
  async run(config) {
    const { DomUtils, SELECTORS, randomDelay, Logger, Search, SessionGuard } = window.__dyAuto;
    const { searchTerms, commentTemplate, maxPerSession } = config;
    let actionCount = 0;

    for (const term of searchTerms) {
      if (actionCount >= maxPerSession || await DomUtils.isTaskStopped()) break;

      // 搜索用户
      await Search.searchUsers(term);
      const users = Search.getUserLinks();

      for (const user of users.slice(0, 10)) {
        if (actionCount >= maxPerSession || await DomUtils.isTaskStopped()) break;

        // 进入用户主页
        window.location.href = user.url;
        await randomDelay(2000, 4000);

        // 查找最新视频
        const videoLink = document.querySelector(SELECTORS.userVideoLink);

        if (videoLink) {
          // 有视频 → 打开并评论
          DomUtils.simulateClick(videoLink);
          await randomDelay(2000, 4000);

          try {
            const commentInput = await DomUtils.waitForElement(SELECTORS.commentInput, 8000);
            await DomUtils.simulateInput(commentInput, commentTemplate);
            await randomDelay(500, 1000);

            const submitBtn = await DomUtils.waitForElement(SELECTORS.commentSubmit, 3000);
            DomUtils.simulateClick(submitBtn);
            await randomDelay(1000, 2000);

            SessionGuard.increment('comment');
            actionCount++;
            await Logger.log('post_comment', `评论用户 ${user.name} 的视频`);
          } catch (e) {
            await Logger.log('post_comment', `评论失败: ${e.message}`, 'fail');
          }
        } else {
          // 无视频 → 关注
          try {
            const followBtn = await DomUtils.waitForElement(SELECTORS.followButton, 5000);
            // 检查是否已关注（按钮文本通常为"关注"或"已关注"）
            const btnText = followBtn.textContent?.trim() || '';
            if (btnText.includes('关注') && !btnText.includes('已关注') && !btnText.includes('互相')) {
              DomUtils.simulateClick(followBtn);
              await randomDelay(1000, 2000);

              SessionGuard.increment('follow');
              actionCount++;
              await Logger.log('follow', `关注用户 ${user.name}（无视频）`);
            } else {
              await Logger.log('follow', `用户 ${user.name} 已关注，跳过`, 'skip');
            }
          } catch (e) {
            await Logger.log('follow', `关注失败: ${e.message}`, 'fail');
          }
        }

        await randomDelay();
      }
    }

    chrome.runtime.sendMessage({
      type: 'TASK_PROGRESS',
      payload: { done: actionCount, total: actionCount, finished: true }
    }).catch(() => {});
  }
};

window.__dyAuto.AutoComment = AutoComment;
