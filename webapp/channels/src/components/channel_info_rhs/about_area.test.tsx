// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';
import type {UserProfile} from '@mattermost/types/users';

import {renderWithContext} from 'tests/react_testing_utils';

import AboutArea from './about_area';

const mockAboutAreaChannel = jest.fn();
const mockAboutAreaDM = jest.fn();
const mockAboutAreaGM = jest.fn();

jest.mock('./about_area_channel', () => (props: any) => {
    mockAboutAreaChannel(props);
    return <div>{'about-area-channel'}</div>;
});
jest.mock('./about_area_dm', () => (props: any) => {
    mockAboutAreaDM(props);
    return <div>{'about-area-dm'}</div>;
});
jest.mock('./about_area_gm', () => (props: any) => {
    mockAboutAreaGM(props);
    return <div>{'about-area-gm'}</div>;
});

describe('channel_info_rhs/about_area', () => {
    const actions = {
        editChannelName: jest.fn(),
        editChannelPurpose: jest.fn(),
        editChannelHeader: jest.fn(),
    };
    const dmUser = {
        user: {id: 'teammate'} as UserProfile,
        display_name: 'teammate',
        is_guest: false,
        status: 'online',
    };
    const gmUsers = [{id: 'u1'} as UserProfile, {id: 'u2'} as UserProfile];

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('passes the header permission and edit action to the DM area', () => {
        renderWithContext(
            <AboutArea
                channel={{id: 'dm', type: 'D'} as Channel}
                dmUser={dmUser}
                canEditChannelProperties={false}
                canEditChannelHeader={true}
                actions={actions}
            />,
        );

        expect(mockAboutAreaDM).toHaveBeenCalledWith(expect.objectContaining({
            canEditChannelHeader: true,
            actions: {editChannelHeader: actions.editChannelHeader},
        }));
        expect(mockAboutAreaChannel).not.toHaveBeenCalled();
        expect(mockAboutAreaGM).not.toHaveBeenCalled();
    });

    test('passes the header permission and edit action to the GM area', () => {
        renderWithContext(
            <AboutArea
                channel={{id: 'gm', type: 'G'} as Channel}
                gmUsers={gmUsers}
                canEditChannelProperties={false}
                canEditChannelHeader={true}
                actions={actions}
            />,
        );

        expect(mockAboutAreaGM).toHaveBeenCalledWith(expect.objectContaining({
            canEditChannelHeader: true,
            actions: {editChannelHeader: actions.editChannelHeader},
        }));
        expect(mockAboutAreaChannel).not.toHaveBeenCalled();
        expect(mockAboutAreaDM).not.toHaveBeenCalled();
    });

    test.each(['O', 'P'] as const)('passes the properties permission and all actions to the channel area for type %s', (type) => {
        renderWithContext(
            <AboutArea
                channel={{id: 'c', type} as Channel}
                canEditChannelProperties={true}
                canEditChannelHeader={false}
                actions={actions}
            />,
        );

        expect(mockAboutAreaChannel).toHaveBeenCalledWith(expect.objectContaining({
            canEditChannelProperties: true,
            actions,
        }));
        expect(mockAboutAreaDM).not.toHaveBeenCalled();
        expect(mockAboutAreaGM).not.toHaveBeenCalled();
    });
});
