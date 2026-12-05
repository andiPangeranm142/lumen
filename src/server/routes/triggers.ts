/**
 * App-install trigger: creates the first daily post when the app is
 * installed.
 *
 * Guarded by the posted:{date} marker AND by a live listing check
 * (`dailyPostAlreadyExists`): the marker alone cannot stop a duplicate
 * when the app was uninstalled and reinstalled, because uninstalling
 * wipes the app's Redis data — including the marker. The listing check
 * finds the post already sitting in the subreddit and skips, so a
 * reinstall can never post a second game for the same day. The marker is
 * claimed BEFORE createPost (and released if the create fails), so a
 * failure between the two can never leave the day unmarked for a second
 * post.
 */
import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { isGameDay, utcDateString } from '../../shared/game';
import { createPost, dailyPostAlreadyExists } from '../core/post';
import { markPosted, unmarkPosted } from '../core/store';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const date = utcDateString();
    if (!isGameDay(date)) {
      // Installed before the epoch: there is no game yet, so create
      // nothing. The scheduler posts Game #1 on the epoch day.
      const input = await c.req.json<OnAppInstallRequest>();
      return c.json<TriggerResponse>(
        {
          status: 'success',
          message: `Before the epoch (${date} has no game); skipping (trigger: ${input.type})`,
        },
        200
      );
    }
    if (await dailyPostAlreadyExists(context.subredditName, date)) {
      const input = await c.req.json<OnAppInstallRequest>();
      return c.json<TriggerResponse>(
        {
          status: 'success',
          message: `Daily post for ${date} already exists; skipping (trigger: ${input.type})`,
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
    const input = await c.req.json<OnAppInstallRequest>();

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Post created in subreddit ${context.subredditName} with id ${post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to create post',
      },
      400
    );
  }
});
