// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel, ChannelStats} from '@mattermost/types/channels';
import type {Team} from '@mattermost/types/teams';
import type {UserProfile} from '@mattermost/types/users';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';

import {act, renderWithContext} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';

import ChannelInfoRHS from './channel_info_rhs';

const mockAboutArea = jest.fn();
jest.mock('./about_area', () => (props: any) => {
    mockAboutArea(props);
    return <div>{'test-about-area'}</div>;
});

describe('channel_info_rhs', () => {
    const OriginalProps = {
        channel: {display_name: 'my channel title', type: 'O'} as Channel,
        isArchived: false,
        channelStats: {} as ChannelStats,
        currentUser: {} as UserProfile,
        currentTeam: {} as Team,
        isFavorite: false,
        isMuted: false,
        isInvitingPeople: false,
        isMobile: false,
        isInManagedCategory: false,
        canManageMembers: true,
        canManageProperties: true,
        channelMembers: [],
        actions: {
            closeRightHandSide: jest.fn(),
            unfavoriteChannel: jest.fn(),
            favoriteChannel: jest.fn(),
            unmuteChannel: jest.fn(),
            muteChannel: jest.fn(),
            openModal: jest.fn(),
            showChannelFiles: jest.fn(),
            showPinnedPosts: jest.fn(),
            showChannelMembers: jest.fn(),
            getChannelStats: jest.fn().mockImplementation(() => Promise.resolve({data: {}})),
        },
    };
    let props: React.ComponentProps<typeof ChannelInfoRHS> = {...OriginalProps};

    beforeEach(() => {
        props = {...OriginalProps};
        mockAboutArea.mockClear();
    });

    describe('about area', () => {
        test('should be editable', async () => {
            renderWithContext(
                <ChannelInfoRHS
                    {...props}
                />,
            );

            await act(async () => {
                props.actions.getChannelStats();
            });

            expect(mockAboutArea).toHaveBeenCalledWith(
                expect.objectContaining({
                    canEditChannelProperties: true,
                }),
            );
        });
        test('should not be editable in archived channel', async () => {
            props.isArchived = true;

            renderWithContext(
                <ChannelInfoRHS
                    {...props}
                />,
            );

            await act(async () => {
                props.actions.getChannelStats();
            });

            expect(mockAboutArea).toHaveBeenCalledWith(
                expect.objectContaining({
                    canEditChannelProperties: false,
                }),
            );
        });
    });

    describe('channel header editing', () => {
        const dmUser = (isBot: boolean) => ({
            user: {id: 'teammate', is_bot: isBot} as UserProfile,
            display_name: 'teammate',
            is_guest: false,
            status: 'online',
        });

        function lastAboutAreaProps() {
            return mockAboutArea.mock.calls[mockAboutArea.mock.calls.length - 1][0];
        }

        test('public channel header is editable with permission', () => {
            renderWithContext(<ChannelInfoRHS {...props}/>);

            expect(lastAboutAreaProps().canEditChannelHeader).toBe(true);
        });

        test('private channel header is not editable without permission', () => {
            props.channel = {display_name: 'private', type: 'P'} as Channel;
            props.canManageProperties = false;
            renderWithContext(<ChannelInfoRHS {...props}/>);

            expect(lastAboutAreaProps().canEditChannelHeader).toBe(false);
        });

        test('archived channel header is not editable', () => {
            props.isArchived = true;
            renderWithContext(<ChannelInfoRHS {...props}/>);

            expect(lastAboutAreaProps().canEditChannelHeader).toBe(false);
        });

        test('DM header is editable by any member without channel permissions', () => {
            props.channel = {display_name: 'dm', type: 'D'} as Channel;
            props.canManageProperties = false;
            props.dmUser = dmUser(false);
            renderWithContext(<ChannelInfoRHS {...props}/>);

            expect(lastAboutAreaProps().canEditChannelHeader).toBe(true);
        });

        test('bot DM header is not editable', () => {
            props.channel = {display_name: 'dm', type: 'D'} as Channel;
            props.dmUser = dmUser(true);
            renderWithContext(<ChannelInfoRHS {...props}/>);

            expect(lastAboutAreaProps().canEditChannelHeader).toBe(false);
        });

        test('GM header is editable by any member without channel permissions', () => {
            props.channel = {display_name: 'gm', type: 'G'} as Channel;
            props.canManageProperties = false;
            renderWithContext(<ChannelInfoRHS {...props}/>);

            expect(lastAboutAreaProps().canEditChannelHeader).toBe(true);
        });

        test('editChannelHeader opens the Edit Header modal', () => {
            renderWithContext(<ChannelInfoRHS {...props}/>);

            lastAboutAreaProps().actions.editChannelHeader();

            expect(props.actions.openModal).toHaveBeenCalledWith(
                expect.objectContaining({
                    modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
                    dialogType: EditChannelHeaderModal,
                    dialogProps: {channel: props.channel},
                }),
            );
        });
    });

    test('editChannelName opens Rename Channel modal', () => {
        props.currentTeam = {name: 'team-1'} as Team;
        renderWithContext(
            <ChannelInfoRHS
                {...props}
            />,
        );

        // Invoke the handler passed into the mocked AboutArea
        const lastArgs = mockAboutArea.mock.calls[mockAboutArea.mock.calls.length - 1][0];
        lastArgs.actions.editChannelName();

        expect(props.actions.openModal).toHaveBeenCalledWith(
            expect.objectContaining({
                modalId: ModalIdentifiers.RENAME_CHANNEL,
                dialogProps: expect.objectContaining({
                    channel: props.channel,
                    teamName: 'team-1',
                }),
            }),
        );
    });
});
