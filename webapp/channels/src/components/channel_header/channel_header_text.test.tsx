// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';

import {openModal} from 'actions/views/modals';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import ChannelHeaderText from './channel_header_text';

jest.mock('actions/views/modals', () => ({
    openModal: jest.fn(() => ({type: 'MOCK_OPEN_MODAL'})),
}));

describe('ChannelHeaderText', () => {
    const defaultTeamId = TestHelper.getTeamMock().id;

    function getStateWithChannelPermissions(channel: Channel, channelPermissions: string[]) {
        return {
            entities: {
                channels: {
                    channels: {
                        [channel.id]: channel,
                    },
                    myMembers: {
                        [channel.id]: {channel_id: channel.id, user_id: 'user_id', roles: 'channel_role'},
                    },
                    roles: {
                        [channel.id]: new Set(['channel_role']),
                    },
                },
                teams: {
                    myMembers: {
                        [defaultTeamId]: {team_id: defaultTeamId, roles: 'team_role'},
                    },
                },
                users: {
                    currentUserId: 'user_id',
                    profiles: {
                        user_id: {
                            id: 'user_id',
                            roles: 'system_role',
                        },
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

    beforeEach(() => {
        jest.mocked(openModal).mockClear();
    });

    test('should render channel header text when header exists for a channel', () => {
        const channel = TestHelper.getChannelMock({header: 'Test Header'});
        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(screen.getByText('Test Header')).toBeInTheDocument();
    });

    test('should render channel header of bot description for bot DM channels', () => {
        const channel = TestHelper.getChannelMock({type: 'D'});
        const botDm = TestHelper.getUserMock({is_bot: true, bot_description: 'Tranquility'});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
                dmUser={botDm}
            />,
        );

        expect(screen.getByText('Tranquility')).toBeInTheDocument();
    });

    test('should return null if the channel has no header and is archived', () => {
        const channel = TestHelper.getChannelMock({delete_at: 1, header: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should return null if its a bot DM channels and its description is empty', () => {
        const channel = TestHelper.getChannelMock({type: 'D'});
        const botDm = TestHelper.getUserMock({is_bot: true, bot_description: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
                dmUser={botDm}
            />,
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should return null for DM channels without header', () => {
        const channel = TestHelper.getChannelMock({type: 'D', header: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should return null for GM channels without header', () => {
        const channel = TestHelper.getChannelMock({type: 'G', header: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should show the add header button for public channels when the user can manage public channel properties', async () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: '', team_id: defaultTeamId});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties']),
        );

        const button = screen.getByRole('button', {name: 'Add a channel header'});
        expect(button).toBeInTheDocument();

        await userEvent.click(button);

        expect(openModal).toHaveBeenCalledTimes(1);
        expect(openModal).toHaveBeenCalledWith(expect.objectContaining({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogProps: {channel},
        }));
    });

    test('should not show the add header button for public channels without permission', () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: '', team_id: defaultTeamId});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, []),
        );

        expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
        expect(container.childNodes.length).toBe(0);
    });

    test('should show the add header button for private channels only with manage_private_channel_properties', () => {
        const channel = TestHelper.getChannelMock({type: 'P', header: '', team_id: defaultTeamId});

        const {unmount} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties']),
        );

        expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
        unmount();

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_private_channel_properties']),
        );

        expect(screen.getByRole('button', {name: 'Add a channel header'})).toBeInTheDocument();
    });

    test('should show the add header button for DM and GM channels the user is a member of', () => {
        const dmChannel = TestHelper.getChannelMock({id: 'dm_channel', type: 'D', header: '', team_id: ''});
        const {unmount} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={dmChannel}
                dmUser={TestHelper.getUserMock({is_bot: false})}
            />,
            getStateWithChannelPermissions(dmChannel, []),
        );

        expect(screen.getByRole('button', {name: 'Add a channel header'})).toBeInTheDocument();
        unmount();

        const gmChannel = TestHelper.getChannelMock({id: 'gm_channel', type: 'G', header: '', team_id: ''});
        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={gmChannel}
            />,
            getStateWithChannelPermissions(gmChannel, []),
        );

        expect(screen.getByRole('button', {name: 'Add a channel header'})).toBeInTheDocument();
    });

    test('should not show the add header button for archived channels even with permission', () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: '', delete_at: 1234, team_id: defaultTeamId});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties']),
        );

        expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
        expect(container.childNodes.length).toBe(0);
    });

    test('should not show the add header button for bot DM channels even when the user is a member', () => {
        const channel = TestHelper.getChannelMock({type: 'D', header: '', team_id: ''});
        const botDm = TestHelper.getUserMock({is_bot: true, bot_description: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
                dmUser={botDm}
            />,
            getStateWithChannelPermissions(channel, []),
        );

        expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
        expect(container.childNodes.length).toBe(0);
    });

    test('should show the existing header instead of the add header button when a header is set', () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: 'Existing header', team_id: defaultTeamId});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties']),
        );

        expect(screen.getByText('Existing header')).toBeInTheDocument();
        expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
    });
});
