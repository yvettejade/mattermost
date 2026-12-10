// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';

import * as modalActions from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';

import {renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import ChannelHeaderText from './channel_header_text';

function getStateWithChannelPermissions(channelId: string, teamId: string, permissions: string[]) {
    return {
        entities: {
            channels: {
                myMembers: {
                    [channelId]: {channel_id: channelId, roles: 'channel_role'},
                },
                roles: {
                    [channelId]: new Set(['channel_role']),
                },
            },
            teams: {
                myMembers: {
                    [teamId]: {team_id: teamId, roles: 'team_role'},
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
                    channel_role: {permissions},
                },
            },
        },
    };
}

describe('ChannelHeaderText', () => {
    const defaultTeamId = TestHelper.getTeamMock().id;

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
        const channel = TestHelper.getChannelMock({type: 'O', delete_at: 1, header: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
            getStateWithChannelPermissions(channel.id, defaultTeamId, ['manage_public_channel_properties']),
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

    describe('empty header', () => {
        const addButtonLabel = 'Add a channel header';

        afterEach(() => {
            jest.restoreAllMocks();
        });

        test.each([
            ['public', 'O', 'manage_public_channel_properties'],
            ['private', 'P', 'manage_private_channel_properties'],
        ])('should show the add button for a %s channel when the user can manage channel properties', (_name, type, permission) => {
            const channel = TestHelper.getChannelMock({type: type as Channel['type'], header: ''});

            renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, [permission]),
            );

            expect(screen.getByRole('button', {name: addButtonLabel})).toBeInTheDocument();
        });

        test('should treat a whitespace-only header as empty', () => {
            const channel = TestHelper.getChannelMock({type: 'O', header: '   '});

            renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, ['manage_public_channel_properties']),
            );

            expect(screen.getByRole('button', {name: addButtonLabel})).toBeInTheDocument();
        });

        test.each([
            ['public', 'O'],
            ['private', 'P'],
        ])('should return null for a %s channel when the user cannot manage channel properties', (_name, type) => {
            const channel = TestHelper.getChannelMock({type: type as Channel['type'], header: ''});

            const {container} = renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, ['test_unrelated_permission']),
            );

            expect(container.childNodes.length).toBe(0);
            expect(screen.queryByRole('button', {name: addButtonLabel})).not.toBeInTheDocument();
        });

        test('should require the permission matching the channel type', () => {
            const channel = TestHelper.getChannelMock({type: 'P', header: ''});

            const {container} = renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, ['manage_public_channel_properties']),
            );

            expect(container.childNodes.length).toBe(0);
        });

        test('should return null for an archived channel even with permission', () => {
            const channel = TestHelper.getChannelMock({type: 'O', header: '', delete_at: 1});

            const {container} = renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, ['manage_public_channel_properties']),
            );

            expect(container.childNodes.length).toBe(0);
        });

        test('should return null for a bot DM without a description', () => {
            const channel = TestHelper.getChannelMock({type: 'D', header: ''});
            const botDm = TestHelper.getUserMock({is_bot: true, bot_description: ''});

            const {container} = renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                    dmUser={botDm}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, ['manage_public_channel_properties']),
            );

            expect(container.childNodes.length).toBe(0);
        });

        test.each([
            ['DM', 'D'],
            ['GM', 'G'],
        ])('should show the add button for a %s without header', (_name, type) => {
            const channel = TestHelper.getChannelMock({type: type as Channel['type'], header: ''});
            const dmUser = TestHelper.getUserMock({is_bot: false});

            renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                    dmUser={dmUser}
                />,
            );

            expect(screen.getByRole('button', {name: addButtonLabel})).toBeInTheDocument();
        });

        test('should return null for an archived DM without header', () => {
            const channel = TestHelper.getChannelMock({type: 'D', header: '', delete_at: 1});

            const {container} = renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
            );

            expect(container.childNodes.length).toBe(0);
        });

        test('should open the Edit Header dialog when the add button is clicked', async () => {
            const openModalSpy = jest.spyOn(modalActions, 'openModal');
            const channel = TestHelper.getChannelMock({type: 'O', header: ''});

            renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, ['manage_public_channel_properties']),
            );

            await userEvent.click(screen.getByRole('button', {name: addButtonLabel}));

            expect(openModalSpy).toHaveBeenCalledTimes(1);
            expect(openModalSpy).toHaveBeenCalledWith({
                modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
                dialogType: EditChannelHeaderModal,
                dialogProps: {channel},
            });
        });
    });

    describe('header with text', () => {
        test('should render the header text and no add button', () => {
            const channel = TestHelper.getChannelMock({type: 'O', header: 'Some header text'});

            renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, ['manage_public_channel_properties']),
            );

            expect(screen.getByText('Some header text')).toBeInTheDocument();
            expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
        });

        test('should still open the popover, not the Edit Header dialog, when the header is clicked', async () => {
            const openModalSpy = jest.spyOn(modalActions, 'openModal');
            const channel = TestHelper.getChannelMock({type: 'O', header: 'First paragraph\n\nSecond paragraph'});

            renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, defaultTeamId, ['manage_public_channel_properties']),
            );

            expect(document.querySelector('.channel-header-text-popover')).not.toBeInTheDocument();

            await userEvent.click(document.querySelector('.header-description__text')!);

            await waitFor(() => {
                expect(document.querySelector('.channel-header-text-popover')).toBeInTheDocument();
            });
            expect(openModalSpy).not.toHaveBeenCalled();
        });
    });
});
