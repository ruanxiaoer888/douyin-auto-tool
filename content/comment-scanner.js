// 功能1：评论区扫描 + 智能私信触达
window.__dyAuto = window.__dyAuto || {};

const CommentScanner = {
  async run(config) {
    const { DomUtils, SELECTORS, randomDelay, Storage, Logger, MessageSender, Search, SessionGuard } = window.__dyAuto;
    const { searchTerms, keywords, messageTemplate, maxPerSession } = config;
    let sentCount = 0;

    for (const term of searchTerms) {
      if (sentCount >= maxPerSession || await DomUtils.isTaskStopped()) break;

      // 1. 搜索关键词
      await Search.searchVideos(term);
      const videos = Search.getVideoLinks();

      for (const video of videos.slice(0, 5)) {
        if (sentCount >= maxPerSession || await DomUtils.isTaskStopped()) break;

        // 2. 打开视频页
        window.location.href = video.url;
        await randomDelay(3000, 5000);

        // 3. 等待评论区加载
        try {
          await DomUtils.waitForElement(SELECTORS.commentList, 15000);
        } catch {
          await Logger.log('scan_comment', `视频评论区加载失败: ${video.url}`, 'fail');
          continue;
        }

        // 4. 滚动加载更多评论
        const commentContainer = document.querySelector(SELECTORS.commentList);
        await DomUtils.scrollToLoadMore(commentContainer, 3);

        // 5. 扫描评论
        const comments = document.querySelectorAll(SELECTORS.commentItem);
        for (const comment of comments) {
          if (sentCount >= maxPerSession || await DomUtils.isTaskStopped()) break;

          const text = comment.querySelector(SELECTORS.commentText)?.textContent || '';
          const matchedKeyword = keywords.find(kw => text.includes(kw));

          if (!matchedKeyword) continue;

          // 6. 提取用户信息
          const userLink = comment.querySelector(SELECTORS.userLink);
          if (!userLink) continue;

          const userId = userLink.href.match(/user\/([^/?]+)/)?.[1];
          if (!userId || await Storage.isSentUser(userId)) continue;

          // 7. 发送私信
          const message = messageTemplate.replace('{keyword}', matchedKeyword);
          const success = await MessageSender.sendToUser(userLink.href, message);

          if (success) {
            await Storage.addSentUser(userId);
            SessionGuard.increment('message');
            sentCount++;
            await Logger.log('send_message', `私信用户 ${userId}，匹配关键词: ${matchedKeyword}`);
          }

          await randomDelay();

          // 返回视频页继续扫描
          window.location.href = video.url;
          await randomDelay(2000, 4000);
          try {
            await DomUtils.waitForElement(SELECTORS.commentList, 10000);
          } catch {
            break;
          }
        }
      }
    }

    // 上报完成
    chrome.runtime.sendMessage({
      type: 'TASK_PROGRESS',
      payload: { done: sentCount, total: sentCount, finished: true }
    }).catch(() => {});
  }
};

window.__dyAuto.CommentScanner = CommentScanner;
