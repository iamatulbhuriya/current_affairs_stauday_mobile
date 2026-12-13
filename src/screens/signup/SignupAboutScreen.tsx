import React, { useMemo } from 'react';
import { ChipSelect } from '../../components/common';
import { strings } from '../../constants/strings';
import { GENDER_OPTIONS, INDIAN_STATES } from '../../constants/signup';
import type { SignupStackScreenProps } from '../../navigators/types';
import { useSignup } from '../../store/slices/signupSlice/signupHooks';
import type { GenderValue } from '../../store/types/signupTypes';
import { PrefBlock, SignupLayout } from './SignupLayout';

/** Step 2 — About you: gender + state. */
export default function SignupAboutScreen({
  navigation,
}: SignupStackScreenProps<'SignupAbout'>) {
  const signup = useSignup();
  const { errors, clearError } = signup;
  const stateOptions = useMemo(
    () => INDIAN_STATES.map(s => ({ id: s.code, name: s.name })),
    [],
  );

  const onNext = () => {
    if (signup.validateStep(1)) {
      navigation.navigate('SignupPreferences');
    }
  };

  return (
    <SignupLayout step={1} onNext={onNext} onBack={navigation.goBack}>
      <PrefBlock error={errors.gender}>
        <ChipSelect
          label={strings.signup.gender}
          description={strings.signup.genderHint}
          options={GENDER_OPTIONS}
          value={signup.gender}
          onChange={value => {
            signup.patchDraft({ gender: (value as GenderValue) || '' });
            if (errors.gender) {
              clearError('gender');
            }
          }}
        />
      </PrefBlock>

      <PrefBlock error={errors.state}>
        <ChipSelect
          label={strings.signup.state}
          description={strings.signup.stateHint}
          options={stateOptions}
          value={signup.state}
          onChange={value => {
            signup.patchDraft({ state: value });
            if (errors.state) {
              clearError('state');
            }
          }}
        />
      </PrefBlock>
    </SignupLayout>
  );
}
