// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {memo} from 'react';
import {FormattedMessage} from 'react-intl';
import {useDispatch} from 'react-redux';

import {PencilOutlineIcon} from '@mattermost/compass-icons/components';
import type {Channel} from '@mattermost/types/channels';
import type {UserProfile} from '@mattermost/types/users';

import {openModal} from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';
import * as Menu from 'components/menu';

import {ModalIdentifiers} from 'utils/constants';

type Props = {
    channel: Channel;
    dmUser?: UserProfile;
    id?: string;
};

const EditConversationHeader = ({channel, dmUser, id}: Props): JSX.Element | null => {
    const dispatch = useDispatch();

    const isArchived = channel.delete_at !== 0;
    const isBotDM = dmUser?.is_bot ?? false;
    if (isArchived || isBotDM) {
        return null;
    }

    const handleEditHeader = () => {
        dispatch(openModal({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel},
        }));
    };

    return (
        <Menu.Item
            id={id ?? 'editConversationHeader'}
            leadingElement={<PencilOutlineIcon size={18}/>}
            onClick={handleEditHeader}
            labels={
                <FormattedMessage
                    id='channel_header.setConversationHeader'
                    defaultMessage='Edit Header'
                />
            }
        />
    );
};

export default memo(EditConversationHeader);
