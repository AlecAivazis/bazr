// @flow
// external imports
import * as React from 'react'
import { View } from 'react-native-web'
import { H1, Label, Text, SecondaryButton, PrimaryButton, Form } from 'quark-web'
import { Overlay, Input } from '~/client/quark'
import PropTypes from 'prop-types'
// local imports
import styles from './styles'
import { createFund } from '~/client/mutations'

type Props = {
    toggle: boolean
}

const _submit = ({ name, environment }) => () => {
    createFund({
        environment,
        variables: { name }
    })
}

const CreateFundOverlay = ({ toggle, ...unused }: Props, { environment }) => (
    <Form
        validate={{
            name: val => ((val && val.length) > 0 ? null : 'name is required')
        }}
    >
        {({ getValue, setValue, getError, hasErrors }) => (
            <Overlay toggle={toggle} {...unused}>
                <H1 style={styles.header}>Create a Fund</H1>
                <Label value="Name" style={styles.input} error={getError('name')}>
                    <Input error={getError('name')} value={getValue('name')} onChange={name => setValue({ name })} />
                </Label>
                <View style={styles.footer}>
                    <SecondaryButton onClick={toggle}>Cancel</SecondaryButton>
                    <PrimaryButton
                        style={styles.submitButton}
                        disabled={hasErrors}
                        onClick={_submit({ name: getValue('name'), environment })}
                    >
                        Deposit Ether
                    </PrimaryButton>
                </View>
            </Overlay>
        )}
    </Form>
)

CreateFundOverlay.contextTypes = {
    environment: PropTypes.any
}

export default CreateFundOverlay
