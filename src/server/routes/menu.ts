/**
 * Post-create menu action (moderator: "Create a new post").
 *
 * Guarded by the posted:{date} marker AND a live listing check
 * (`dailyPostAlreadyExists`), so a manual post cannot duplicate the
 * scheduled one — and a reinstall (which wipes the Redis marker)
 * cannot duplicate it either. If today's post already exists the menu
 * answers with a toast instead of creating. The marker is claimed
 * BEFORE createPost (and released if the create fails), so a failure
 * between the two can never leave the day unmarked for a second post.
 *
 * Remove-duplicate menu action (moderator: "Remove duplicate post").
 * One-time cleanup for a double post: lists the subreddit's newest
 * posts, deletes every post with today's title fragment EXCEPT the
 * newest one, and toasts the result. It is a no-op once the duplicate
 * is gone.
 */
import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, reddit } from '@devvit/web/server';
import { gameNumberForDate, utcDateString } from '../../shared/game';
import {
  createPost,
  dailyPostAlreadyExists,
  dailyPostTitleFragment,
} from '../core/post';
import { markPosted, unmarkPosted } from '../core/store';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const date = utcDateString();
    if (await dailyPostAlreadyExists(context.subredditName, date)) {
      return c.json<UiResponse>(
        {
          showToast: `Today's Lumen post already exists (${date})`,
        },
        200
      );
    }
    await markPosted(date);
    let post;
    try {
      post = await createPost();
    } catch (error) {
      await unmarkPosted(date);
      throw error;
    }

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});

menu.post('/remove-duplicate', async (c) => {
  try {
    const date = utcDateString();
    const fragment = dailyPostTitleFragment(gameNumberForDate(date));
    const posts = await reddit
      .getNewPosts({ subredditName: context.subredditName, limit: 10 })
      .all();
    const matches = posts.filter((post) =>
      post.title.includes(fragment)
    );
    if (matches.length <= 1) {
      return c.json<UiResponse>(
        {
          showToast: 'No duplicate Lumen post found — nothing to remove.',
        },
        200
      );
    }
    // Keep the newest match; delete the rest.
    const [keep, ...duplicates] = matches;
    if (keep === undefined) {
      return c.json<UiResponse>(
        { showToast: 'No duplicate Lumen post found — nothing to remove.' },
        200
      );
    }
    for (const duplicate of duplicates) {
      const post = await reddit.getPostById(duplicate.id);
      await post.delete();
    }
    return c.json<UiResponse>(
      {
        showToast: `Removed ${duplicates.length} duplicate Lumen post(s). The newest post (${keep.id}) was kept.`,
      },
      200
    );
  } catch (error) {
    console.error(`Error removing duplicate post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to remove the duplicate post.',
      },
      400
    );
  }
});
