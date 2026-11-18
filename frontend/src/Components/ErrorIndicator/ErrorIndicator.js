import React from 'react'
import { useTranslation } from 'react-i18next'
import './ErrorIndicator.css'

const ErrorIndicator = () => {
	const { t } = useTranslation()
	return (
			<div className="error-indicator">
				<span className="boom">{t('errors.boom', 'BOOM!')}</span>
				<span>
					{t('errors.something_wrong', 'something has gone terribly wrong')}
				</span>
				<span>
					{t('errors.specialists_on_it', '(but we have already set specialists to fix it)')}
				</span>
			</div>
		)
}

export default ErrorIndicator