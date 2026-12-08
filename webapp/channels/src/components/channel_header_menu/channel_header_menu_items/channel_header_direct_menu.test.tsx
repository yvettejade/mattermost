// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {UserProfile} from '@mattermost/types/users';
import type {DeepPartial} from '@mattermost/types/utilities';

import {WithTestMenuContext} from 'components/menu/menu_context_test';

import {renderWithContext, screen} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

import type {GlobalState} from 'types/store';

import ChannelHeaderDirectMenu from './channel_header_direct_menu';

const DM_CHANNEL_ID = 'dm_channel_id';
const CURRENT_USER_ID = 'user_id';
const OTHER_USER_ID = 'other_user_id';
const DM_CHANNEL_NAME = `${OTHER_USER_ID}__${CURRENT_USER_ID}`;

function getBaseState(overrides?: DeepPartial<GlobalState>): DeepPartial<GlobalState> {
    const channel = TestHelper.getChannelMock({id: DM_CHANNEL_ID, name: DM_CHANNEL_NAME, type: 'D'});
    const currentUser = TestHelper.getUserMock({id: CURRENT_USER_ID});
    return {
        entities: {
            channels: {
                channels: {
                    [DM_CHANNEL_ID]: channel,
                },
                myMembers: {
                    [DM_CHANNEL_ID]: {channel_id: DM_CHANNEL_ID, user_id: CURRENT_USER_ID},
                },
            },
            general: {
                config: {
                    EnableAutoTranslation: 'true',
                },
            },
            users: {
                currentUserId: CURRENT_USER_ID,
                profiles: {
                    [CURRENT_USER_ID]: currentUser,
                },
            },
        },
        ...overrides,
    };
}

function getStateWithOtherUser(otherUser: UserProfile): DeepPartial<GlobalState> {
    const state = getBaseState();
    state.entities!.users!.profiles![OTHER_USER_ID] = otherUser;
    return state;
}

function getStateWithRestrictedDMAndGM(): DeepPartial<GlobalState> {
    const state = getBaseState();
    state!.entities!.general!.config!.RestrictDMAndGMAutotranslation = 'true';
    return state;
}

describe('components/ChannelHeaderMenu/ChannelHeaderDirectMenu', () => {
    const channel = TestHelper.getChannelMock({id: DM_CHANNEL_ID, name: DM_CHANNEL_NAME, type: 'D'});
    const user = TestHelper.getUserMock({id: CURRENT_USER_ID});
    const defaultProps = {
        channel,
        user,
        isMuted: false,
        isMobile: false,
        isFavorite: false,
        pluginItems: [],
        isChannelBookmarksEnabled: false,
        isChannelAutotranslated: false,
    };

    it('shows Channel Settings when RestrictDMAndGMAutotranslation is not enabled', () => {
        renderWithContext(
            <WithTestMenuContext>
                <ChannelHeaderDirectMenu {...defaultProps}/>
            </WithTestMenuContext>,
            getBaseState(),
        );

        expect(screen.getByText('Channel Settings')).toBeInTheDocument();
    });

    it('does not show Channel Settings when RestrictDMAndGMAutotranslation is enabled', () => {
        renderWithContext(
            <WithTestMenuContext>
                <ChannelHeaderDirectMenu {...defaultProps}/>
            </WithTestMenuContext>,
            getStateWithRestrictedDMAndGM(),
        );

        expect(screen.queryByText('Channel Settings')).not.toBeInTheDocument();
        expect(screen.getByText('Edit Header')).toBeInTheDocument();
    });

    it('shows Edit Header for a DM with another user', () => {
        renderWithContext(
            <WithTestMenuContext>
                <ChannelHeaderDirectMenu {...defaultProps}/>
            </WithTestMenuContext>,
            getStateWithOtherUser(TestHelper.getUserMock({id: OTHER_USER_ID, is_bot: false})),
        );

        expect(screen.getByText('Edit Header')).toBeInTheDocument();
    });

    it('does not show Edit Header for a bot DM', () => {
        renderWithContext(
            <WithTestMenuContext>
                <ChannelHeaderDirectMenu {...defaultProps}/>
            </WithTestMenuContext>,
            getStateWithOtherUser(TestHelper.getUserMock({id: OTHER_USER_ID, is_bot: true})),
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    it('does not show Edit Header for an archived DM', () => {
        const state = getBaseState();
        state.entities!.channels!.channels![DM_CHANNEL_ID]!.delete_at = 1234567890;

        renderWithContext(
            <WithTestMenuContext>
                <ChannelHeaderDirectMenu
                    {...defaultProps}
                    channel={{...channel, delete_at: 1234567890}}
                />
            </WithTestMenuContext>,
            state,
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    it('shows Auto-translation menu when isChannelAutotranslated is true', () => {
        renderWithContext(
            <WithTestMenuContext>
                <ChannelHeaderDirectMenu
                    {...defaultProps}
                    isChannelAutotranslated={true}
                />
            </WithTestMenuContext>,
            getBaseState(),
        );

        expect(screen.getByText(/Auto-translation/i)).toBeInTheDocument();
    });

    it('does not show Auto-translation menu when isChannelAutotranslated is false', () => {
        renderWithContext(
            <WithTestMenuContext>
                <ChannelHeaderDirectMenu
                    {...defaultProps}
                    isChannelAutotranslated={false}
                />
            </WithTestMenuContext>,
            getBaseState(),
        );

        expect(screen.queryByText(/Auto-translation/i)).not.toBeInTheDocument();
    });
});
