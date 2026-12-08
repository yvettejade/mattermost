// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';
import type {DeepPartial} from '@mattermost/types/utilities';

import {renderWithContext, screen, fireEvent, userEvent} from 'tests/react_testing_utils';

import type {GlobalState} from 'types/store';

import AboutAreaChannel from './about_area_channel';

const initialState: DeepPartial<GlobalState> = {
    entities: {
        channels: {
            currentChannelId: 'current_channel_id',
            myMembers: {
                current_channel_id: {
                    channel_id: 'current_channel_id',
                    user_id: 'current_user_id',
                    roles: 'channel_role',
                    mention_count: 1,
                    msg_count: 9,
                },
            },
            channels: {
                current_channel_id: {
                    id: 'current_channel_id',
                    name: 'default-name',
                    display_name: 'Default',
                    delete_at: 0,
                    type: 'O',
                    team_id: 'team_id',
                },
                current_user_id__existingId: {
                    id: 'current_user_id__existingId',
                    name: 'current_user_id__existingId',
                    display_name: 'Default',
                    delete_at: 0,
                    type: 'D',
                    team_id: 'team_id',
                },
            },
            channelsInTeam: {
                'team-id': new Set(['current_channel_id']),
            },
            messageCounts: {
                current_channel_id: {total: 10},
                current_user_id__existingId: {total: 0},
            },
        },
        teams: {
            currentTeamId: 'team-id',
            teams: {
                'team-id': {
                    id: 'team_id',
                    name: 'team-1',
                    display_name: 'Team 1',
                },
            },
            myMembers: {
                'team-id': {roles: 'team_role'},
            },
        },
        users: {
            currentUserId: 'current_user_id',
            profiles: {
                current_user_id: {roles: 'system_role'},
            },
        },
        groups: {
            groups: {},
            syncables: {},
            myGroups: [],
            stats: {},
        },
        emojis: {customEmoji: {}},
        preferences: {
            myPreferences: {
                'display_settings--name_format': {
                    category: 'display_settings',
                    name: 'name_format',
                    user_id: 'current_user_id',
                    value: 'username',
                },
            },
        },
        roles: {
            roles: {
                system_role: {
                    permissions: [],
                },
                team_role: {
                    permissions: [],
                },
                channel_role: {
                    permissions: [],
                },
            },
        },
        general: {
            license: {IsLicensed: 'false'},
            serverVersion: '5.4.0',
            config: {PostEditTimeLimit: '-1'},
        },
    },
};

describe('channel_info_rhs/about_area_channel', () => {
    const defaultProps = {
        channel: {
            id: 'test-c-id',
            name: 'my-channel',
            header: 'my channel header',
            purpose: 'my channel purpose',
            display_name: 'My Channel',
        } as Channel,
        channelURL: 'https://my-url.mm',
        canEditChannelProperties: true,
        actions: {
            editChannelName: jest.fn(),
            editChannelPurpose: jest.fn(),
            editChannelHeader: jest.fn(),
        },
    };

    test('should display channel purpose', () => {
        renderWithContext(
            <AboutAreaChannel
                {...defaultProps}
            />,
            initialState,
        );

        expect(screen.getByText('my channel purpose')).toBeInTheDocument();
    });

    test('should display channel header', () => {
        renderWithContext(
            <AboutAreaChannel
                {...defaultProps}
            />,
            initialState,
        );

        expect(screen.getByText('my channel header')).toBeInTheDocument();

        // Channel name, purpose and header are all editable
        expect(screen.getAllByLabelText('Edit')).toHaveLength(3);
    });

    test('should trigger editChannelName when clicking channel display name', () => {
        const props = {
            ...defaultProps,
            actions: {
                ...defaultProps.actions,
                editChannelName: jest.fn(),
            },
        };

        renderWithContext(
            <AboutAreaChannel
                {...props}
            />,
            initialState,
        );

        const editButtons = screen.getAllByLabelText('Edit');
        fireEvent.click(editButtons[0]);
        expect(props.actions.editChannelName).toHaveBeenCalled();
    });

    test('should show "Add a channel header" when the header is empty and the user can edit', async () => {
        const props = {
            ...defaultProps,
            channel: {...defaultProps.channel, header: ''},
            actions: {
                ...defaultProps.actions,
                editChannelHeader: jest.fn(),
            },
        };

        renderWithContext(
            <AboutAreaChannel
                {...props}
            />,
            initialState,
        );

        expect(screen.getByText('Channel Header')).toBeInTheDocument();
        const addButton = screen.getByText('Add a channel header');
        expect(addButton).toBeInTheDocument();

        await userEvent.click(addButton);
        expect(props.actions.editChannelHeader).toHaveBeenCalledTimes(1);
    });

    test('should trigger editChannelHeader when clicking the header edit button', async () => {
        const props = {
            ...defaultProps,
            channel: {...defaultProps.channel, purpose: ''},
            actions: {
                ...defaultProps.actions,
                editChannelHeader: jest.fn(),
                editChannelPurpose: jest.fn(),
            },
        };

        renderWithContext(
            <AboutAreaChannel
                {...props}
            />,
            initialState,
        );

        // Edit buttons are rendered for the channel name and the header; the purpose is empty
        const editButtons = screen.getAllByLabelText('Edit');
        await userEvent.click(editButtons[editButtons.length - 1]);

        expect(props.actions.editChannelHeader).toHaveBeenCalledTimes(1);
        expect(props.actions.editChannelPurpose).not.toHaveBeenCalled();
    });

    test('should show the header as read-only text when the user cannot edit', () => {
        renderWithContext(
            <AboutAreaChannel
                {...defaultProps}
                canEditChannelProperties={false}
            />,
            initialState,
        );

        expect(screen.getByText('my channel header')).toBeInTheDocument();
        expect(screen.queryByLabelText('Edit')).not.toBeInTheDocument();
        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
    });

    test('should hide the header section when the header is empty and the user cannot edit', () => {
        renderWithContext(
            <AboutAreaChannel
                {...defaultProps}
                channel={{...defaultProps.channel, header: ''}}
                canEditChannelProperties={false}
            />,
            initialState,
        );

        expect(screen.queryByText('Channel Header')).not.toBeInTheDocument();
        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
    });
});
