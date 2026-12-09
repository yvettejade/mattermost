// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';
import type {UserProfile} from '@mattermost/types/users';

import {renderWithContext} from 'tests/react_testing_utils';
import Constants from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import AboutArea from './about_area';
import type {DMUser} from './channel_info_rhs';

const mockAboutAreaDM = jest.fn();
const mockAboutAreaGM = jest.fn();
const mockAboutAreaChannel = jest.fn();

jest.mock('./about_area_dm', () => (props: any) => {
    mockAboutAreaDM(props);
    return <div/>;
});
jest.mock('./about_area_gm', () => (props: any) => {
    mockAboutAreaGM(props);
    return <div/>;
});
jest.mock('./about_area_channel', () => (props: any) => {
    mockAboutAreaChannel(props);
    return <div/>;
});

describe('channel_info_rhs/about_area', () => {
    const actions = {
        editChannelName: jest.fn(),
        editChannelPurpose: jest.fn(),
        editChannelHeader: jest.fn(),
    };

    function getDMUser(isBot: boolean): DMUser {
        return {
            user: TestHelper.getUserMock({is_bot: isBot}),
            display_name: 'user',
            is_guest: false,
            status: Constants.UserStatuses.ONLINE,
        };
    }

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('passes the header editing action to public and private channels', () => {
        renderWithContext(
            <AboutArea
                channel={TestHelper.getChannelMock({type: 'O'})}
                canEditChannelProperties={true}
                actions={actions}
            />,
        );

        expect(mockAboutAreaChannel).toHaveBeenCalledWith(expect.objectContaining({
            canEditChannelProperties: true,
            actions,
        }));
    });

    test('DMs with regular users are editable', () => {
        renderWithContext(
            <AboutArea
                channel={TestHelper.getChannelMock({type: 'D'})}
                dmUser={getDMUser(false)}
                canEditChannelProperties={false}
                actions={actions}
            />,
        );

        expect(mockAboutAreaDM).toHaveBeenCalledWith(expect.objectContaining({
            canEditChannelHeader: true,
            actions: {editChannelHeader: actions.editChannelHeader},
        }));
    });

    test('bot DMs are not editable', () => {
        renderWithContext(
            <AboutArea
                channel={TestHelper.getChannelMock({type: 'D'})}
                dmUser={getDMUser(true)}
                canEditChannelProperties={false}
                actions={actions}
            />,
        );

        expect(mockAboutAreaDM).toHaveBeenCalledWith(expect.objectContaining({canEditChannelHeader: false}));
    });

    test('archived DMs are not editable', () => {
        renderWithContext(
            <AboutArea
                channel={TestHelper.getChannelMock({type: 'D', delete_at: 1})}
                dmUser={getDMUser(false)}
                canEditChannelProperties={false}
                actions={actions}
            />,
        );

        expect(mockAboutAreaDM).toHaveBeenCalledWith(expect.objectContaining({canEditChannelHeader: false}));
    });

    test('GMs are editable unless archived', () => {
        const gmUsers: UserProfile[] = [TestHelper.getUserMock({id: 'u1'}), TestHelper.getUserMock({id: 'u2'})];
        const gm = TestHelper.getChannelMock({type: 'G'}) as Channel;

        const {unmount} = renderWithContext(
            <AboutArea
                channel={gm}
                gmUsers={gmUsers}
                canEditChannelProperties={false}
                actions={actions}
            />,
        );
        expect(mockAboutAreaGM).toHaveBeenLastCalledWith(expect.objectContaining({canEditChannelHeader: true}));
        unmount();

        renderWithContext(
            <AboutArea
                channel={{...gm, delete_at: 1}}
                gmUsers={gmUsers}
                canEditChannelProperties={false}
                actions={actions}
            />,
        );
        expect(mockAboutAreaGM).toHaveBeenLastCalledWith(expect.objectContaining({canEditChannelHeader: false}));
    });
});
