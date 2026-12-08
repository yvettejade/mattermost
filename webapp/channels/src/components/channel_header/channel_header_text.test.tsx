// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import * as modalActions from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import ChannelHeaderText from './channel_header_text';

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

    test('should render the add header button for DM channels without header', () => {
        const channel = TestHelper.getChannelMock({type: 'D', header: ''});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(screen.getByRole('button', {name: 'Add a channel header'})).toBeInTheDocument();
    });

    test('should render the add header button for GM channels without header', () => {
        const channel = TestHelper.getChannelMock({type: 'G', header: ''});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(screen.getByRole('button', {name: 'Add a channel header'})).toBeInTheDocument();
    });

    test('should not render the add header button for a bot DM without a description', () => {
        const channel = TestHelper.getChannelMock({type: 'D', header: ''});
        const botDm = TestHelper.getUserMock({is_bot: true, bot_description: ''});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
                dmUser={botDm}
            />,
        );

        expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
        expect(container.childNodes.length).toBe(0);
    });

    test('should not render the add header button for archived DM channels', () => {
        const channel = TestHelper.getChannelMock({type: 'D', header: '', delete_at: 1});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(container.childNodes.length).toBe(0);
    });

    describe('empty header in public and private channels', () => {
        function getStateWithChannelPermissions(channelId: string, permissions: string[]) {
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

        test.each([
            ['O', 'manage_public_channel_properties'],
            ['P', 'manage_private_channel_properties'],
        ] as const)('should render the add header button for a %s channel when the user can manage its properties', (type, permission) => {
            const channel = TestHelper.getChannelMock({type, header: '', team_id: defaultTeamId});

            renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, [permission]),
            );

            expect(screen.getByRole('button', {name: 'Add a channel header'})).toBeInTheDocument();
        });

        test('should open the edit header modal when the add header button is clicked', async () => {
            const channel = TestHelper.getChannelMock({type: 'O', header: '', team_id: defaultTeamId});
            const openModalSpy = jest.spyOn(modalActions, 'openModal');

            renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, ['manage_public_channel_properties']),
            );

            await userEvent.click(screen.getByRole('button', {name: 'Add a channel header'}));

            expect(openModalSpy).toHaveBeenCalledTimes(1);
            expect(openModalSpy).toHaveBeenCalledWith(expect.objectContaining({
                modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
                dialogType: EditChannelHeaderModal,
                dialogProps: {channel},
            }));

            openModalSpy.mockRestore();
        });

        test('should not render the add header button without permission', () => {
            const channel = TestHelper.getChannelMock({type: 'O', header: '', team_id: defaultTeamId});

            const {container} = renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, ['test_channel_permission']),
            );

            expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
            expect(container.childNodes.length).toBe(0);
        });

        test('should not render the add header button with only the other channel type permission', () => {
            const channel = TestHelper.getChannelMock({type: 'P', header: '', team_id: defaultTeamId});

            const {container} = renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, ['manage_public_channel_properties']),
            );

            expect(container.childNodes.length).toBe(0);
        });

        test('should not render the add header button for archived channels even with permission', () => {
            const channel = TestHelper.getChannelMock({type: 'O', header: '', delete_at: 1, team_id: defaultTeamId});

            const {container} = renderWithContext(
                <ChannelHeaderText
                    teamId={defaultTeamId}
                    channel={channel}
                />,
                getStateWithChannelPermissions(channel.id, ['manage_public_channel_properties']),
            );

            expect(container.childNodes.length).toBe(0);
        });
    });

    test('should still open the header popover when an existing multi-paragraph header is clicked', async () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: 'First paragraph\n\nSecond paragraph'});

        const {container} = renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(document.querySelector('.channel-header-text-popover')).not.toBeInTheDocument();

        await userEvent.click(container.querySelector('.header-description__text')!);

        expect(await screen.findByRole('tooltip')).toHaveClass('channel-header-text-popover');
    });

    test('should still render the header text and not the add button when a header exists', () => {
        const channel = TestHelper.getChannelMock({type: 'O', header: 'Existing header'});

        renderWithContext(
            <ChannelHeaderText
                teamId={defaultTeamId}
                channel={channel}
            />,
        );

        expect(screen.getByText('Existing header')).toBeInTheDocument();
        expect(screen.queryByRole('button', {name: 'Add a channel header'})).not.toBeInTheDocument();
    });
});
