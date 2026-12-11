// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';
import type {UserProfile} from '@mattermost/types/users';

import {fireEvent, renderWithContext, screen} from 'tests/react_testing_utils';
import Constants from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import AboutArea from './about_area';
import type {DMUser} from './channel_info_rhs';

describe('channel_info_rhs/about_area', () => {
    const makeActions = () => ({
        editChannelName: jest.fn(),
        editChannelPurpose: jest.fn(),
        editChannelHeader: jest.fn(),
    });

    const makeDmUser = (isBot = false): DMUser => ({
        user: TestHelper.getUserMock({id: 'dm-user-id', username: 'dm_user', is_bot: isBot}),
        display_name: 'dm_user',
        is_guest: false,
        status: Constants.UserStatuses.ONLINE,
    });

    const gmUsers = [
        TestHelper.getUserMock({id: 'gm-user-1', username: 'gm_user_1'}),
        TestHelper.getUserMock({id: 'gm-user-2', username: 'gm_user_2'}),
    ] as UserProfile[];

    const makeChannel = (overrides: Partial<Channel>) => TestHelper.getChannelMock({
        id: 'channel-id',
        name: 'my-channel',
        display_name: 'My Channel',
        header: '',
        purpose: '',
        delete_at: 0,
        ...overrides,
    });

    test('public channel with an empty header shows Add a channel header and opens the dialog', () => {
        const actions = makeActions();
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'O'})}
                canEditChannelProperties={true}
                actions={actions}
            />,
        );

        expect(screen.getByText('Channel Header')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Add a channel header'));
        expect(actions.editChannelHeader).toHaveBeenCalledTimes(1);
    });

    test('private channel with an empty header shows Add a channel header and opens the dialog', () => {
        const actions = makeActions();
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'P'})}
                canEditChannelProperties={true}
                actions={actions}
            />,
        );

        fireEvent.click(screen.getByText('Add a channel header'));
        expect(actions.editChannelHeader).toHaveBeenCalledTimes(1);
    });

    test('channel without edit permission does not show Add a channel header', () => {
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'O'})}
                canEditChannelProperties={false}
                actions={makeActions()}
            />,
        );

        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
    });

    test('direct message with an empty header is editable', () => {
        const actions = makeActions();
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'D'})}
                dmUser={makeDmUser()}
                canEditChannelProperties={false}
                actions={actions}
            />,
        );

        fireEvent.click(screen.getByText('Add a channel header'));
        expect(actions.editChannelHeader).toHaveBeenCalledTimes(1);
    });

    test('direct message with a header is editable even without channel property permission', () => {
        const actions = makeActions();
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'D', header: 'dm header'})}
                dmUser={makeDmUser()}
                canEditChannelProperties={false}
                actions={actions}
            />,
        );

        expect(screen.getByText('dm header')).toBeInTheDocument();
        fireEvent.click(screen.getByLabelText('Edit'));
        expect(actions.editChannelHeader).toHaveBeenCalledTimes(1);
    });

    test('archived direct message is not editable', () => {
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'D', header: 'dm header', delete_at: 1})}
                dmUser={makeDmUser()}
                canEditChannelProperties={false}
                actions={makeActions()}
            />,
        );

        expect(screen.getByText('dm header')).toBeInTheDocument();
        expect(screen.queryByLabelText('Edit')).not.toBeInTheDocument();
    });

    test('archived direct message with an empty header shows no add control', () => {
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'D', delete_at: 1})}
                dmUser={makeDmUser()}
                canEditChannelProperties={false}
                actions={makeActions()}
            />,
        );

        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
    });

    test('bot DM is not editable', () => {
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'D'})}
                dmUser={makeDmUser(true)}
                canEditChannelProperties={false}
                actions={makeActions()}
            />,
        );

        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
        expect(screen.queryByText('Channel Header')).not.toBeInTheDocument();
    });

    test('group message with an empty header is editable', () => {
        const actions = makeActions();
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'G'})}
                gmUsers={gmUsers}
                canEditChannelProperties={false}
                actions={actions}
            />,
        );

        fireEvent.click(screen.getByText('Add a channel header'));
        expect(actions.editChannelHeader).toHaveBeenCalledTimes(1);
    });

    test('archived group message is not editable', () => {
        renderWithContext(
            <AboutArea
                channel={makeChannel({type: 'G', header: 'gm header', delete_at: 1})}
                gmUsers={gmUsers}
                canEditChannelProperties={false}
                actions={makeActions()}
            />,
        );

        expect(screen.getByText('gm header')).toBeInTheDocument();
        expect(screen.queryByLabelText('Edit')).not.toBeInTheDocument();
        expect(screen.queryByText('Add a channel header')).not.toBeInTheDocument();
    });
});
