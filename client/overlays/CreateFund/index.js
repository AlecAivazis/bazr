// @flow
// external imports
import * as React from 'react'
import { View } from 'react-native-web'
import { H1, Label, Text, SecondaryButton, PrimaryButton, Form } from 'quark-web'
import { Overlay, Input } from '~/client/quark'
import PropTypes from 'prop-types'
// local imports
import styles from './styles'
import { createFund, deposit, depositEther } from '~/client/mutations'

type Props = {
    toggle: boolean
}

type State = {
    step: 'getName' | 'collectDeposit' | 'completed'
}

class CreateFundOverlay extends React.Component<Props, State> {
    state = { step: 'getName' }

    static contextTypes = {
        environment: PropTypes.any
    }

    componentWillReceiveProps(nextProps) {
        // if we are toggling
        if (nextProps.visible !== this.props.visible) {
            this.setState({ step: 'getName' })
        }
    }

    _submit = ({ name, deposit }) => async () => {
        // grab the environment out of the context
        const { environment } = this.context

        try {
            // try to deploy a fund with the given name
            var { createFund: fund } = await createFund({
                environment,
                variables: { name }
            })
        } catch (errs) {
            return console.error('error creating fund', errs[0])
        }

        // make an initial deposit
        this.setState({
            step: 'collectDeposit'
        })

        // deposit the designated amount to the new fund
        try {
            // try to deploy a fund with the given name
            await depositEther({
                environment,
                input: {
                    address: fund.address,
                    amount: deposit
                }
            })
        } catch (errs) {
            return console.error('error depositing ether', errs, errs[0])
        }

        // we're done here
        this.setState({
            step: 'completed'
        })
    }

    _getName = () => (
        <Form
            validate={{
                name: val => ((val && val.length) > 0 ? null : 'name is required')
            }}
        >
            {({ getValue, setValue, getError, hasErrors }) => (
                <React.Fragment>
                    <Label value="Name" style={styles.input} error={getError('name')}>
                        <Input
                            error={getError('name')}
                            value={getValue('name')}
                            onChange={name => setValue({ name })}
                        />
                    </Label>
                    <Label value="Initial Deposit" style={styles.input} error={getError('name')}>
                        <Input
                            error={getError('deposit')}
                            value={getValue('deposit')}
                            onChange={deposit => setValue({ deposit })}
                        />
                    </Label>
                    <View style={styles.footer}>
                        <SecondaryButton onClick={this.props.toggle}>Cancel</SecondaryButton>
                        <PrimaryButton
                            style={styles.submitButton}
                            disabled={hasErrors}
                            onClick={this._submit({
                                name: getValue('name'),
                                deposit: getValue('deposit')
                            })}
                        >
                            Deposit Ether
                        </PrimaryButton>
                    </View>
                </React.Fragment>
            )}
        </Form>
    )

    _collectingDeposit = () => <Text>Collecting deposit...</Text>

    _finished = () => <Text>finished!</Text>

    render() {
        const { toggle, visible } = this.props

        return (
            <Overlay toggle={toggle} visible={visible}>
                <H1 style={styles.header}>Create a Fund</H1>
                {
                    do {
                        if (this.state.step === 'getName') {
                            ;<this._getName />
                        } else if (this.state.step === 'collectDeposit') {
                            ;<this._collectingDeposit />
                        } else {
                            ;<this._finished />
                        }
                    }
                }
            </Overlay>
        )
    }
}

export default CreateFundOverlay
