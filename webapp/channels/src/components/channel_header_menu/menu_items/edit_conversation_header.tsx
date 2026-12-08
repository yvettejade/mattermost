// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {memo, useCallback} from 'react';
import {FormattedMessage} from 'react-intl';
import {useDispatch, useSelector} from 'react-redux';

import {PencilOutlineIcon} from '@mattermost/compass-icons/components';
import type {Channel} from '@mattermost/types/channels';

import {openModal} from 'actions/views/modals';

import EditChannelHeaderModal, {canEditChannelHeader} from 'components/edit_channel_header_modal';
import * as Menu from 'components/menu';

import {ModalIdentifiers} from 'utils/constants';

import type {GlobalState} from 'types/store';

type Props = {
    channel: Channel;
};

const EditConversationHeader = ({channel}: Props): JSX.Element | null => {
    const dispatch = useDispatch();
    const canEdit = useSelector((state: GlobalState) => canEditChannelHeader(state, channel));

    const handleClick = useCallback(() => {
        dispatch(openModal({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel},
        }));
    }, [dispatch, channel]);

    if (channel.delete_at || !canEdit) {
        return null;
    }

    return (
        <Menu.Item
            id='channelEditHeader'
            onClick={handleClick}
            leadingElement={<PencilOutlineIcon size={18}/>}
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
