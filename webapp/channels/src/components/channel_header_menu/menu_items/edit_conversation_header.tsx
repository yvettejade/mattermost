// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import {FormattedMessage} from 'react-intl';
import {useDispatch} from 'react-redux';

import {PencilOutlineIcon} from '@mattermost/compass-icons/components';
import type {Channel} from '@mattermost/types/channels';
import type {UserProfile} from '@mattermost/types/users';

import {openModal} from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';
import * as Menu from 'components/menu';

import {Constants, ModalIdentifiers} from 'utils/constants';

type Props = {
    channel: Channel;
    dmUser?: UserProfile;
    id?: string;
};

export default function EditConversationHeader({channel, dmUser, id}: Props): JSX.Element | null {
    const dispatch = useDispatch();

    const isBotDM = channel.type === Constants.DM_CHANNEL && (dmUser?.is_bot ?? false);
    if (isBotDM || channel.delete_at > 0) {
        return null;
    }

    const handleClick = () => {
        dispatch(openModal({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel},
        }));
    };

    return (
        <Menu.Item
            id={id}
            leadingElement={<PencilOutlineIcon size={18}/>}
            onClick={handleClick}
            labels={
                <FormattedMessage
                    id='channel_header.setConversationHeader'
                    defaultMessage='Edit Header'
                />
            }
        />
    );
}
