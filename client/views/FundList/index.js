// external imports
import * as React from 'react'
import { View } from 'react-native-web'
import { Link } from 'react-router-dom'
import { H1, PrimaryButton, BooleanState } from 'quark-web'
import PropTypes from 'prop-types'
import { graphql } from 'react-relay'
// local imports
import styles from './styles'
import { QueryRenderer } from '~/client/components'
import { CreateFundOverlay } from '~/client/overlays'
import FundListRow from './FundListRow'

const FundList = (_, { environment }) => (
    <BooleanState>
        {({ state, toggle }) => (
            <React.Fragment>
                <CreateFundOverlay visible={state} toggle={toggle} />
                <View style={styles.header}>
                    <H1>My Funds</H1>
                    <PrimaryButton onClick={toggle}>Create a Fund</PrimaryButton>
                </View>
                <QueryRenderer
                    query={graphql`
                        query FundListQuery {
                            funds {
                                address
                                ...FundListRow_fund
                            }
                        }
                    `}
                    render={({ funds }) =>
                        funds.map((fund, i) => (
                            <FundListRow fund={fund} key={fund.address} last={i === funds.length - 1} />
                        ))
                    }
                />
            </React.Fragment>
        )}
    </BooleanState>
)

FundList.contextTypes = {
    environment: PropTypes.any
}

export default FundList
