// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';
import type {DeepPartial} from '@mattermost/types/utilities';

import {openModal} from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';

import {renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import type {GlobalState} from 'types/store';

import ChannelHeaderText from './channel_header_text';

jest.mock('actions/views/modals', () => ({
    openModal: jest.fn(() => ({type: 'MOCK_OPEN_MODAL'})),
}));

describe('ChannelHeaderText', () => {
    const defaultTeamId = TestHelper.getTeamMock().id;

    function getStateWithChannelPermissions(channel: Channel, permissions: string[]): DeepPartial<GlobalState> {
        return {
            entities: {
                channels: {
                    myMembers: {
                        [channel.id]: {channel_id: channel.id, roles: 'channel_role'},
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
                        system_role: {permissions: ['test_system_permission']},
                        team_role: {permissions: ['test_team_permission']},
                        channel_role: {permissions},
                    },
                },
            },
        };
    }

    beforeEach(() => {
        jest.clearAllMocks();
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
        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
    });

    test('should render the popover for a non-empty header even when the user can edit it', async () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: 'Test Header\n\nSecond paragraph'});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties']),
        );

        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();

        expect(document.querySelector('.channel-header-text-popover')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Test Header'));

        await waitFor(() => expect(document.querySelector('.channel-header-text-popover')).toBeInTheDocument());
        expect(openModal).not.toHaveBeenCalled();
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

    test('should render nothing if its a bot DM channel and its description is empty', () => {
        const channel = TestHelper.getChannelMock({type: 'D', header: ''});
        const botDm = TestHelper.getUserMock({is_bot: true, bot_description: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
                dmUser={botDm}
            />,
        );

        expect(container.childNodes.length).toBe(0);
        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
    });

    test('should render nothing for a bot DM even when the channel has an empty header and the user has permissions', () => {
        const channel = TestHelper.getChannelMock({type: 'D', header: ''});
        const botDm = TestHelper.getUserMock({is_bot: true, bot_description: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
                dmUser={botDm}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties', 'manage_private_channel_properties']),
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should render nothing if the channel has no header and is archived', () => {
        const channel = TestHelper.getChannelMock({type: 'O', delete_at: 1, header: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties']),
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should render nothing for an archived DM without a header', () => {
        const channel = TestHelper.getChannelMock({type: 'D', delete_at: 1, header: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should render nothing for a public channel without header when the user lacks the permission', () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_private_channel_properties']),
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should render nothing for a private channel without header when the user lacks the permission', () => {
        const channel = TestHelper.getChannelMock({type: 'P', header: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties']),
        );

        expect(container.childNodes.length).toBe(0);
    });

    test('should render the add button for a public channel without header when the user has the permission', async () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: ''});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_public_channel_properties']),
        );

        await userEvent.click(screen.getByRole('button', {name: 'Add a channel header'}));

        expect(openModal).toHaveBeenCalledWith({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel},
        });
    });

    test('should render the add button for a private channel without header when the user has the permission', () => {
        const channel = TestHelper.getChannelMock({type: 'P', header: '   '});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel, ['manage_private_channel_properties']),
        );

        expect(screen.getByRole('button', {name: 'Add a channel header'})).toBeInTheDocument();
    });

    test('should render the add button for a DM without header', async () => {
        const channel = TestHelper.getChannelMock({type: 'D', header: ''});
        const dmUser = TestHelper.getUserMock({is_bot: false});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
                dmUser={dmUser}
            />,
        );

        await userEvent.click(screen.getByRole('button', {name: 'Add a channel header'}));

        expect(openModal).toHaveBeenCalledWith(expect.objectContaining({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogProps: {channel},
        }));
    });

    test('should render the add button for a GM without header', () => {
        const channel = TestHelper.getChannelMock({type: 'G', header: ''});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(screen.getByRole('button', {name: 'Add a channel header'})).toBeInTheDocument();
    });
});
