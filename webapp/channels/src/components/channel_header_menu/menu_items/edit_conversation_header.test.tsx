// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';
import type {DeepPartial} from '@mattermost/types/utilities';

import * as modalActions from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';
import {WithTestMenuContext} from 'components/menu/menu_context_test';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import type {GlobalState} from 'types/store';

import EditConversationHeader from './edit_conversation_header';

const CURRENT_USER_ID = 'current_user_id';

function getState(channel: Channel, {isMember = true, channelPermissions = [] as string[]} = {}): DeepPartial<GlobalState> {
    return {
        entities: {
            channels: {
                channels: {
                    [channel.id]: channel,
                },
                myMembers: isMember ? {
                    [channel.id]: {channel_id: channel.id, user_id: CURRENT_USER_ID, roles: 'channel_role'},
                } : {},
                roles: isMember ? {
                    [channel.id]: new Set(['channel_role']),
                } : {},
            },
            teams: {
                myMembers: {
                    [channel.team_id]: {team_id: channel.team_id, roles: 'team_role'},
                },
            },
            users: {
                currentUserId: CURRENT_USER_ID,
                profiles: {
                    [CURRENT_USER_ID]: TestHelper.getUserMock({id: CURRENT_USER_ID, roles: 'system_role'}),
                },
            },
            roles: {
                roles: {
                    system_role: {permissions: []},
                    team_role: {permissions: []},
                    channel_role: {permissions: channelPermissions},
                },
            },
        },
    };
}

describe('components/ChannelHeaderMenu/MenuItems/EditConversationHeader', () => {
    beforeEach(() => {
        jest.spyOn(modalActions, 'openModal');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('should open the edit channel header modal when clicked', async () => {
        const channel = TestHelper.getChannelMock({id: 'dm_channel', type: 'D', team_id: ''});

        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
            getState(channel),
        );

        const menuItem = screen.getByText('Edit Header');
        expect(menuItem).toBeInTheDocument();

        await userEvent.click(menuItem);

        expect(modalActions.openModal).toHaveBeenCalledTimes(1);
        expect(modalActions.openModal).toHaveBeenCalledWith({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel},
        });
    });

    test('should render for GM members', () => {
        const channel = TestHelper.getChannelMock({id: 'gm_channel', type: 'G', team_id: ''});

        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
            getState(channel),
        );

        expect(screen.getByText('Edit Header')).toBeInTheDocument();
    });

    test('should not render when the user is not a member of the DM', () => {
        const channel = TestHelper.getChannelMock({id: 'dm_channel', type: 'D', team_id: ''});

        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
            getState(channel, {isMember: false}),
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    test('should not render for archived channels', () => {
        const channel = TestHelper.getChannelMock({id: 'gm_channel', type: 'G', team_id: '', delete_at: 1234});

        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
            getState(channel),
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    test('should require manage_public_channel_properties for public channels', () => {
        const channel = TestHelper.getChannelMock({id: 'public_channel', type: 'O', team_id: 'team_id'});

        const {unmount} = renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
            getState(channel),
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
        unmount();

        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
            getState(channel, {channelPermissions: ['manage_public_channel_properties']}),
        );

        expect(screen.getByText('Edit Header')).toBeInTheDocument();
    });
});
