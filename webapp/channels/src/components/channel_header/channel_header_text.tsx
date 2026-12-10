// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import {FormattedMessage} from 'react-intl';
import {useDispatch, useSelector} from 'react-redux';

import {Button} from '@mattermost/shared/components/button';
import type {Channel} from '@mattermost/types/channels';
import type {Team} from '@mattermost/types/teams';
import type {UserProfile} from '@mattermost/types/users';

import {Permissions} from 'mattermost-redux/constants';
import {haveIChannelPermission} from 'mattermost-redux/selectors/entities/roles';

import {openModal} from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';

import {Constants, ModalIdentifiers} from 'utils/constants';
import {isChannelNamesMap} from 'utils/text_formatting';

import type {GlobalState} from 'types/store';

import {ChannelHeaderTextPopover} from './channel_header_text_popover';

interface Props {
    teamId?: Team['id'];
    channel: Channel;
    dmUser?: UserProfile;
}

export default function ChannelHeaderText(props: Props) {
    const dispatch = useDispatch();

    const isDirectOrGroup = props.channel.type === Constants.DM_CHANNEL || props.channel.type === Constants.GM_CHANNEL;
    const isPrivate = props.channel.type === Constants.PRIVATE_CHANNEL;
    const hasChannelPropertiesPermission = useSelector((state: GlobalState) => haveIChannelPermission(
        state,
        props.teamId,
        props.channel.id,
        isPrivate ? Permissions.MANAGE_PRIVATE_CHANNEL_PROPERTIES : Permissions.MANAGE_PUBLIC_CHANNEL_PROPERTIES,
    ));

    const isBotDMChannel = props.channel.type === Constants.DM_CHANNEL && (props.dmUser?.is_bot ?? false);
    const headerText = isBotDMChannel ? props.dmUser?.bot_description ?? '' : props.channel?.header ?? '';
    const hasHeaderText = headerText.trim().length > 0;

    if (!hasHeaderText) {
        const isArchived = props.channel.delete_at > 0;
        const canEditHeader = !isArchived && !isBotDMChannel && (isDirectOrGroup || hasChannelPropertiesPermission);

        if (!canEditHeader) {
            return null;
        }

        const openEditHeaderModal = () => {
            dispatch(openModal({
                modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
                dialogType: EditChannelHeaderModal,
                dialogProps: {channel: props.channel},
            }));
        };

        return (
            <Button
                type='button'
                id='channelHeaderAddHeaderButton'
                emphasis='tertiary'
                size='xs'
                onClick={openEditHeaderModal}
            >
                <FormattedMessage
                    id='channel_header.headerText.addNewButton'
                    defaultMessage='Add a channel header'
                />
            </Button>
        );
    }

    return (
        <ChannelHeaderTextPopover
            text={headerText}
            channelMentionsNameMap={
                isChannelNamesMap(props.channel?.props?.channel_mentions) ? props.channel.props.channel_mentions : undefined
            }
        />
    );
}
