// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useState} from 'react';
import {useIntl} from 'react-intl';
import {useDispatch, useSelector} from 'react-redux';

import {GenericModal} from '@mattermost/components';
import type {Channel} from '@mattermost/types/channels';

import type {ActionResult} from 'mattermost-redux/types/actions';

import {setShowPreviewOnEditChannelHeaderModal} from 'actions/views/textbox';
import {showPreviewOnEditChannelHeaderModal} from 'selectors/views/textbox';

import type {TextboxElement} from 'components/textbox';
import AdvancedTextbox from 'components/widgets/advanced_textbox/advanced_textbox';

import Constants from 'utils/constants';
import * as Keyboard from 'utils/keyboard';

export const HEADER_MAX_LENGTH = 1024;

type Props = {
    channel: Channel;
    onExited: () => void;
    ctrlSend?: boolean;
    actions: {
        patchChannel: (channelId: string, patch: Partial<Channel>) => Promise<ActionResult>;
    };
};

export default function EditChannelHeaderModal({channel, onExited, ctrlSend = false, actions}: Props) {
    const {formatMessage} = useIntl();
    const dispatch = useDispatch();
    const shouldShowPreview = useSelector(showPreviewOnEditChannelHeaderModal);

    const [show, setShow] = useState(true);
    const [header, setHeader] = useState(channel.header ?? '');
    const [serverError, setServerError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const isDMorGM = channel.type === Constants.DM_CHANNEL || channel.type === Constants.GM_CHANNEL;
    const isTooLong = header.trim().length > HEADER_MAX_LENGTH;

    const lengthError = isTooLong ? formatMessage({
        id: 'edit_channel_header_modal.error',
        defaultMessage: 'The text entered exceeds the character limit. The channel header is limited to {maxLength} characters.',
    }, {
        maxLength: HEADER_MAX_LENGTH,
    }) : undefined;

    const handleHide = useCallback(() => setShow(false), []);

    const togglePreview = useCallback(() => {
        dispatch(setShowPreviewOnEditChannelHeaderModal(!shouldShowPreview));
    }, [dispatch, shouldShowPreview]);

    const handleChange = useCallback((e: React.ChangeEvent<TextboxElement>) => {
        setHeader(e.target.value);
        setServerError('');
    }, []);

    const handleSave = useCallback(async () => {
        if (isSaving || isTooLong) {
            return;
        }

        setIsSaving(true);
        const {data, error} = await actions.patchChannel(channel.id, {header: header.trim()});
        setIsSaving(false);

        if (error || !data) {
            setServerError(error?.message || formatMessage({
                id: 'edit_channel_header_modal.save_error',
                defaultMessage: 'Unable to save the channel header. Please try again.',
            }));
            return;
        }

        setServerError('');
        handleHide();
    }, [actions, channel.id, formatMessage, handleHide, header, isSaving, isTooLong]);

    const handleKeyPress = useCallback((e: React.KeyboardEvent<TextboxElement>) => {
        if (!Keyboard.isKeyPressed(e, Constants.KeyCodes.ENTER) || e.nativeEvent.isComposing) {
            return;
        }

        const shouldSave = ctrlSend ? Keyboard.cmdOrCtrlPressed(e) : !e.shiftKey && !e.altKey;
        if (shouldSave) {
            e.preventDefault();
            handleSave();
        }
    }, [ctrlSend, handleSave]);

    const title = isDMorGM ? formatMessage({
        id: 'edit_channel_header_modal.title_dm',
        defaultMessage: 'Edit Header',
    }) : formatMessage({
        id: 'edit_channel_header_modal.title',
        defaultMessage: 'Edit Header for {channel}',
    }, {
        channel: channel.display_name,
    });

    return (
        <GenericModal
            id='editChannelHeaderModal'
            ariaLabel={title}
            modalHeaderText={title}
            show={show}
            onHide={handleHide}
            onExited={onExited}
            compassDesign={true}
            handleConfirm={handleSave}
            handleCancel={handleHide}
            autoCloseOnConfirmButton={false}
            confirmButtonText={formatMessage({id: 'edit_channel_header_modal.save', defaultMessage: 'Save'})}
            cancelButtonText={formatMessage({id: 'edit_channel_header_modal.cancel', defaultMessage: 'Cancel'})}
            isConfirmDisabled={isSaving || isTooLong}
            errorText={serverError || undefined}
        >
            <AdvancedTextbox
                id='edit_channel_header_textbox'
                value={header}
                channelId={channel.id}
                onChange={handleChange}
                onKeyPress={handleKeyPress}
                createMessage={formatMessage({id: 'edit_channel_header_modal.placeholder', defaultMessage: 'Enter the Channel Header'})}
                maxLength={HEADER_MAX_LENGTH}
                preview={shouldShowPreview}
                togglePreview={togglePreview}
                useChannelMentions={false}
                descriptionMessage={formatMessage({id: 'edit_channel_header_modal.description', defaultMessage: 'Edit the text appearing next to the channel name in the header.'})}
                hasError={isTooLong}
                errorMessage={lengthError}
                showCharacterCount={isTooLong}
            />
        </GenericModal>
    );
}
