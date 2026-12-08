// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useEffect, useState} from 'react';
import {FormattedMessage, useIntl} from 'react-intl';
import {useDispatch, useSelector} from 'react-redux';

import {GenericModal} from '@mattermost/components';
import type {Channel} from '@mattermost/types/channels';
import type {ServerError} from '@mattermost/types/errors';

import {patchChannel} from 'mattermost-redux/actions/channels';
import {getBool} from 'mattermost-redux/selectors/entities/preferences';

import {setShowPreviewOnEditChannelHeaderModal} from 'actions/views/textbox';
import {showPreviewOnEditChannelHeaderModal} from 'selectors/views/textbox';

import type {TextboxElement} from 'components/textbox';
import AdvancedTextbox from 'components/widgets/advanced_textbox/advanced_textbox';

import Constants from 'utils/constants';
import {isKeyPressed} from 'utils/keyboard';

import type {GlobalState} from 'types/store';

export const CHANNEL_HEADER_MAX_LENGTH = 1024;

type Props = {
    channel: Channel;
    onExited: () => void;
};

export default function EditChannelHeaderModal({channel, onExited}: Props) {
    const {formatMessage} = useIntl();
    const dispatch = useDispatch();

    const showPreview = useSelector(showPreviewOnEditChannelHeaderModal);
    const ctrlSend = useSelector((state: GlobalState) => getBool(state, Constants.Preferences.CATEGORY_ADVANCED_SETTINGS, 'send_on_ctrl_enter'));

    const [show, setShow] = useState(true);
    const [header, setHeader] = useState(channel.header ?? '');
    const [serverError, setServerError] = useState<ServerError | null>(null);
    const [saving, setSaving] = useState(false);

    const isTooLong = header.length > CHANNEL_HEADER_MAX_LENGTH;

    useEffect(() => {
        return () => {
            dispatch(setShowPreviewOnEditChannelHeaderModal(false));
        };
    }, [dispatch]);

    const handleChange = useCallback((e: React.ChangeEvent<TextboxElement>) => {
        setHeader(e.target.value);
        setServerError(null);
    }, []);

    const togglePreview = useCallback(() => {
        dispatch(setShowPreviewOnEditChannelHeaderModal(!showPreview));
    }, [dispatch, showPreview]);

    const handleSave = useCallback(async () => {
        if (saving || isTooLong) {
            return;
        }

        if (header === (channel.header ?? '')) {
            setShow(false);
            return;
        }

        setSaving(true);
        const result = await dispatch(patchChannel(channel.id, {header}));
        setSaving(false);

        if (result.error) {
            setServerError(result.error as ServerError);
            return;
        }

        setShow(false);
    }, [channel.header, channel.id, dispatch, header, isTooLong, saving]);

    const handleKeyPress = useCallback((e: React.KeyboardEvent<TextboxElement>) => {
        if (!isKeyPressed(e, Constants.KeyCodes.ENTER)) {
            return;
        }

        const shouldSave = ctrlSend ? e.ctrlKey : !e.shiftKey && !e.altKey;
        if (shouldSave) {
            e.preventDefault();
            handleSave();
        }
    }, [ctrlSend, handleSave]);

    const handleCancel = useCallback(() => {
        setShow(false);
    }, []);

    const isDMOrGM = channel.type === Constants.DM_CHANNEL || channel.type === Constants.GM_CHANNEL;
    const title = isDMOrGM ? (
        <FormattedMessage
            id='edit_channel_header_modal.title_dm'
            defaultMessage='Edit Header'
        />
    ) : (
        <FormattedMessage
            id='edit_channel_header_modal.title'
            defaultMessage='Edit Header for {channel}'
            values={{channel: channel.display_name}}
        />
    );

    let errorMessage: string | undefined;
    if (isTooLong) {
        errorMessage = formatMessage({
            id: 'edit_channel_header_modal.error',
            defaultMessage: 'The text entered exceeds the character limit. The channel header is limited to {maxLength} characters.',
        }, {maxLength: CHANNEL_HEADER_MAX_LENGTH});
    } else if (serverError) {
        errorMessage = serverError.message;
    }

    return (
        <GenericModal
            id='editChannelHeaderModal'
            className='EditChannelHeaderModal'
            compassDesign={true}
            show={show}
            onHide={handleCancel}
            onExited={onExited}
            modalHeaderText={title}
            modalHeaderTextId='editChannelHeaderModalLabel'
            ariaLabelledby='editChannelHeaderModalLabel'
            handleCancel={handleCancel}
            handleConfirm={handleSave}
            autoCloseOnConfirmButton={false}
            isConfirmDisabled={saving || isTooLong}
            confirmButtonText={
                <FormattedMessage
                    id='edit_channel_header_modal.save'
                    defaultMessage='Save'
                />
            }
            cancelButtonText={
                <FormattedMessage
                    id='edit_channel_header_modal.cancel'
                    defaultMessage='Cancel'
                />
            }
            bodyOverflowVisible={true}
        >
            <AdvancedTextbox
                id='edit_textbox'
                value={header}
                channelId={channel.id}
                onChange={handleChange}
                onKeyPress={handleKeyPress}
                createMessage={formatMessage({id: 'edit_channel_header_modal.placeholder', defaultMessage: 'Enter the Channel Header'})}
                maxLength={CHANNEL_HEADER_MAX_LENGTH}
                preview={showPreview}
                togglePreview={togglePreview}
                useChannelMentions={false}
                descriptionMessage={formatMessage({id: 'edit_channel_header_modal.description', defaultMessage: 'Edit the text appearing next to the channel name in the header.'})}
                hasError={Boolean(errorMessage)}
                errorMessage={errorMessage}
                showCharacterCount={isTooLong}
            />
        </GenericModal>
    );
}
