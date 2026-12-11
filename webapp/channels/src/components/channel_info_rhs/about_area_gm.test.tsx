// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';
import type {UserProfile} from '@mattermost/types/users';
import type {DeepPartial} from '@mattermost/types/utilities';

import {fireEvent, renderWithContext, screen} from 'tests/react_testing_utils';

import type {GlobalState} from 'types/store';

import AboutAreaGM from './about_area_gm';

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
                'test-u-id': {username: 'my username'},
                'test-u-id2': {username: 'my username 2'},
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
    views: {
        browser: {
            windowSize: '',
        },
    },
};

describe('channel_info_rhs/about_area_gm', () => {
    const defaultProps = {
        channel: {
            id: 'test-c-id',
            header: 'my channel header',
        } as Channel,
        gmUsers: [
            {
                id: 'test-u-id',
                last_picture_update: 1234,
                username: 'my username',
            } as UserProfile,
            {
                id: 'test-u-id2',
                last_picture_update: 4321,
                username: 'my username2',
            } as UserProfile,
        ],
        canEditChannelHeader: false,
        actions: {
            editChannelHeader: jest.fn(),
        },
    };

    test('should display users avatar', () => {
        renderWithContext(
            <AboutAreaGM
                {...defaultProps}
            />,
            initialState,
        );

        expect(screen.getByAltText('my username profile image')).toBeInTheDocument();
        expect(screen.getByAltText('my username2 profile image')).toBeInTheDocument();
    });

    test('should display user names', () => {
        renderWithContext(
            <AboutAreaGM
                {...defaultProps}
            />,
            initialState,
        );

        expect(screen.getByText('my username')).toBeInTheDocument();
    });

    test('should display channel header', () => {
        renderWithContext(
            <AboutAreaGM
                {...defaultProps}
            />,
            initialState,
        );

        expect(screen.getByText('my channel header')).toBeInTheDocument();
        expect(screen.queryByLabelText('Edit')).not.toBeInTheDocument();
    });

    test('should allow editing the channel header when editable', () => {
        const props = {
            ...defaultProps,
            canEditChannelHeader: true,
            actions: {editChannelHeader: jest.fn()},
        };
        renderWithContext(
            <AboutAreaGM
                {...props}
            />,
            initialState,
        );

        expect(screen.getByText('Channel Header')).toBeInTheDocument();
        fireEvent.click(screen.getByLabelText('Edit'));
        expect(props.actions.editChannelHeader).toHaveBeenCalledTimes(1);
    });

    test('should show an add channel header button when the header is empty and editable', () => {
        const props = {
            ...defaultProps,
            channel: {...defaultProps.channel, header: ''},
            canEditChannelHeader: true,
            actions: {editChannelHeader: jest.fn()},
        };
        renderWithContext(
            <AboutAreaGM
                {...props}
            />,
            initialState,
        );

        fireEvent.click(screen.getByText('Add a channel header'));
        expect(props.actions.editChannelHeader).toHaveBeenCalledTimes(1);
    });

    test('should not show the channel header section when the header is empty and not editable', () => {
        renderWithContext(
            <AboutAreaGM
                {...defaultProps}
                channel={{...defaultProps.channel, header: ''}}
            />,
            initialState,
        );

        expect(screen.queryByText('Channel Header')).not.toBeInTheDocument();
        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
    });
});
