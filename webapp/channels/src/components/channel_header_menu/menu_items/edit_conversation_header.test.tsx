// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {openModal} from 'actions/views/modals';

import {WithTestMenuContext} from 'components/menu/menu_context_test';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import EditConversationHeader from './edit_conversation_header';

jest.mock('actions/views/modals', () => ({
    openModal: jest.fn((modalData) => ({type: 'MOCK_OPEN_MODAL', modalData})),
}));

jest.mock('components/edit_channel_header_modal', () => ({
    __esModule: true,
    default: () => null,
}));

describe('components/ChannelHeaderMenu/MenuItems/EditConversationHeader', () => {
    const directChannel = TestHelper.getChannelMock({id: 'dm_id', type: 'D', delete_at: 0});
    const groupChannel = TestHelper.getChannelMock({id: 'gm_id', type: 'G', delete_at: 0});

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('opens the edit channel header modal for a direct message', async () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader
                    channel={directChannel}
                    dmUser={TestHelper.getUserMock({is_bot: false})}
                />
            </WithTestMenuContext>,
        );

        await userEvent.click(screen.getByText('Edit Header'));

        expect(openModal).toHaveBeenCalledTimes(1);
        expect(openModal).toHaveBeenCalledWith(expect.objectContaining({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogProps: {channel: directChannel},
        }));
    });

    test('opens the edit channel header modal for a group message', async () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={groupChannel}/>
            </WithTestMenuContext>,
        );

        await userEvent.click(screen.getByText('Edit Header'));

        expect(openModal).toHaveBeenCalledWith(expect.objectContaining({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogProps: {channel: groupChannel},
        }));
    });

    test('is not rendered for a bot direct message', () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader
                    channel={directChannel}
                    dmUser={TestHelper.getUserMock({is_bot: true})}
                />
            </WithTestMenuContext>,
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    test('is not rendered for an archived conversation', () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={{...groupChannel, delete_at: 1234567890}}/>
            </WithTestMenuContext>,
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });
});
