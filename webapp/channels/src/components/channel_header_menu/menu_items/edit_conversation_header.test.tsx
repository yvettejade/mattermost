// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {openModal} from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';
import {WithTestMenuContext} from 'components/menu/menu_context_test';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import EditConversationHeader from './edit_conversation_header';

jest.mock('actions/views/modals', () => ({
    openModal: jest.fn(() => ({type: 'MOCK_OPEN_MODAL'})),
}));

describe('components/ChannelHeaderMenu/MenuItems/EditConversationHeader', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test.each([
        ['direct', 'D'],
        ['group', 'G'],
    ] as const)('renders the Edit Header item and opens the dialog for a %s message', async (_name, type) => {
        const channel = TestHelper.getChannelMock({id: 'conversation_id', type});

        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
        );

        const menuItem = screen.getByText('Edit Header');
        expect(menuItem).toBeInTheDocument();

        await userEvent.click(menuItem);

        expect(openModal).toHaveBeenCalledTimes(1);
        expect(openModal).toHaveBeenCalledWith({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel},
        });
    });
});
