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
    openModal: jest.fn(() => ({type: 'MOCK_OPEN_MODAL'})),
}));

describe('components/ChannelHeaderMenu/MenuItems/EditConversationHeader', () => {
    const dmChannel = TestHelper.getChannelMock({id: 'dm_id', type: 'D'});
    const gmChannel = TestHelper.getChannelMock({id: 'gm_id', type: 'G'});

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('should open the edit channel header modal for a DM', async () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader
                    channel={dmChannel}
                    dmUser={TestHelper.getUserMock({is_bot: false})}
                />
            </WithTestMenuContext>,
        );

        await userEvent.click(screen.getByText('Edit Header'));

        expect(openModal).toHaveBeenCalledWith(expect.objectContaining({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogProps: {channel: dmChannel},
        }));
    });

    test('should open the edit channel header modal for a GM', async () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={gmChannel}/>
            </WithTestMenuContext>,
        );

        await userEvent.click(screen.getByText('Edit Header'));

        expect(openModal).toHaveBeenCalledWith(expect.objectContaining({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogProps: {channel: gmChannel},
        }));
    });

    test('should not render for bot DMs', () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader
                    channel={dmChannel}
                    dmUser={TestHelper.getUserMock({is_bot: true})}
                />
            </WithTestMenuContext>,
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    test('should not render for archived conversations', () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={{...gmChannel, delete_at: 1}}/>
            </WithTestMenuContext>,
        );

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });
});
