// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import {Modal} from 'react-bootstrap';
import {FormattedMessage, injectIntl} from 'react-intl';
import type {IntlShape} from 'react-intl';

import {Button} from '@mattermost/shared/components/button';
import {isMobile} from '@mattermost/shared/utils/user_agent';
import type {Channel} from '@mattermost/types/channels';
import type {ServerError} from '@mattermost/types/errors';

import type {ActionResult} from 'mattermost-redux/types/actions';

import Textbox, {TextboxLinks, type TextboxClass, type TextboxElement} from 'components/textbox';

import Constants from 'utils/constants';
import * as Keyboard from 'utils/keyboard';
import * as Utils from 'utils/utils';

const headerMaxLength = 1024;

type Actions = {
    patchChannel: (channelId: string, patch: Partial<Channel>) => Promise<ActionResult>;
    setShowPreview: (showPreview: boolean) => void;
}

type Props = {
    onExited: () => void;
    channel: Channel;
    ctrlSend: boolean;
    showPreview: boolean;
    actions: Actions;
    intl: IntlShape;
}

type State = {
    header: string;
    serverError: ServerError | null;
    show: boolean;
    saving: boolean;
}

export class EditChannelHeaderModal extends React.PureComponent<Props, State> {
    private textboxRef: React.RefObject<TextboxClass>;
    private saving = false;

    constructor(props: Props) {
        super(props);
        this.textboxRef = React.createRef();

        this.state = {
            header: props.channel.header || '',
            serverError: null,
            show: true,
            saving: false,
        };
    }

    handleEntering = () => {
        this.textboxRef.current?.focus();
    };

    onHide = () => {
        this.props.actions.setShowPreview(false);
        this.setState({show: false});
    };

    handleChange = (e: React.ChangeEvent<TextboxElement>) => {
        const header = e.target.value;
        if (header.length > headerMaxLength) {
            this.setState({
                header,
                serverError: {
                    server_error_id: 'model.channel.is_valid.header.app_error',
                    message: 'Invalid header length',
                },
            });
            return;
        }

        this.setState({
            header,
            serverError: null,
        });
    };

    handleKeyDown = (e: React.KeyboardEvent<TextboxElement>) => {
        if (Utils.isUnhandledLineBreakKeyCombo(e)) {
            e.preventDefault();
            this.setState({header: Utils.insertLineBreakFromKeyEvent(e.nativeEvent)});
            return;
        }

        if (isMobile()) {
            return;
        }

        const submitOnEnter = this.props.ctrlSend ? e.ctrlKey : !e.ctrlKey;
        if (Keyboard.isKeyPressed(e, Constants.KeyCodes.ENTER) && submitOnEnter && !e.shiftKey && !e.altKey) {
            e.preventDefault();
            this.handleSave();
        }
    };

    // Textbox requires this callback. Enter is handled in handleKeyDown.
    handleKeyPress = () => {};

    togglePreview = () => {
        this.props.actions.setShowPreview(!this.props.showPreview);
    };

    handleSave = async () => {
        const header = this.state.header.trim();
        if (header.length > headerMaxLength || this.saving) {
            return;
        }

        if (header === (this.props.channel.header || '')) {
            this.onHide();
            return;
        }

        this.saving = true;
        this.setState({saving: true});
        const {error} = await this.props.actions.patchChannel(this.props.channel.id, {header});
        if (error) {
            this.saving = false;
            this.setState({
                serverError: error,
                saving: false,
            });
            return;
        }

        this.onHide();
    };

    renderError() {
        const {serverError} = this.state;
        if (!serverError) {
            return null;
        }

        let errorMsg: React.ReactNode = serverError.message;
        if (serverError.server_error_id === 'model.channel.is_valid.header.app_error') {
            errorMsg = (
                <FormattedMessage
                    id='edit_channel_header_modal.error'
                    defaultMessage='The text entered exceeds the character limit. The channel header is limited to {maxLength} characters.'
                    values={{
                        maxLength: headerMaxLength,
                    }}
                />
            );
        }

        return (
            <div className='form-group has-error'>
                <br/>
                <label className='control-label'>{errorMsg}</label>
            </div>
        );
    }

    render() {
        const {formatMessage} = this.props.intl;
        const isDirect = this.props.channel.type === Constants.DM_CHANNEL;

        const title = isDirect ? (
            <FormattedMessage
                id='edit_channel_header_modal.title_dm'
                defaultMessage='Edit Header'
            />
        ) : (
            <FormattedMessage
                id='edit_channel_header_modal.title'
                defaultMessage='Edit Header for {channel}'
                values={{
                    channel: this.props.channel.display_name,
                }}
            />
        );

        return (
            <Modal
                dialogClassName='a11y__modal'
                show={this.state.show}
                onHide={this.onHide}
                onEntering={this.handleEntering}
                onExited={this.props.onExited}
                role='none'
                aria-labelledby='editChannelHeaderModalLabel'
            >
                <Modal.Header closeButton={true}>
                    <Modal.Title
                        componentClass='h1'
                        id='editChannelHeaderModalLabel'
                    >
                        {title}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body bsClass='modal-body edit-modal-body'>
                    <div>
                        <label
                            htmlFor='edit_textbox'
                            className='textarea-label'
                        >
                            <FormattedMessage
                                id='edit_channel_header_modal.description'
                                defaultMessage='Edit the text appearing next to the channel name in the header.'
                            />
                        </label>
                        <Textbox
                            ref={this.textboxRef}
                            value={this.state.header}
                            onChange={this.handleChange}
                            onKeyPress={this.handleKeyPress}
                            onKeyDown={this.handleKeyDown}
                            supportsCommands={false}
                            suggestionListPosition='bottom'
                            createMessage={formatMessage({
                                id: 'edit_channel_header_modal.placeholder',
                                defaultMessage: 'Enter the Channel Header',
                            })}
                            channelId={this.props.channel.id}
                            id='edit_textbox'
                            characterLimit={headerMaxLength}
                            preview={this.props.showPreview}
                            useChannelMentions={false}
                        />
                        <div className='post-create-footer'>
                            <TextboxLinks
                                showPreview={this.props.showPreview}
                                updatePreview={this.togglePreview}
                                hasText={this.state.header.length > 0}
                                hasExceededCharacterLimit={this.state.header.length > headerMaxLength}
                                previewMessageLink={
                                    <FormattedMessage
                                        id='edit_channel_header_modal.previewHeader'
                                        defaultMessage='Edit'
                                    />
                                }
                            />
                        </div>
                        {this.renderError()}
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        type='button'
                        emphasis='tertiary'
                        onClick={this.onHide}
                    >
                        <FormattedMessage
                            id='edit_channel_header_modal.cancel'
                            defaultMessage='Cancel'
                        />
                    </Button>
                    <Button
                        type='button'
                        emphasis='primary'
                        disabled={this.state.saving || this.state.header.length > headerMaxLength}
                        onClick={this.handleSave}
                    >
                        <FormattedMessage
                            id='edit_channel_header_modal.save'
                            defaultMessage='Save'
                        />
                    </Button>
                </Modal.Footer>
            </Modal>
        );
    }
}

export default injectIntl(EditChannelHeaderModal);
