import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  keyboardAvoidingView: {
    flex: 1,
    backgroundColor: '#EDF5FB',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  compactScrollContent: {
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  logoSection: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 440,
    minHeight: 112,
    marginBottom: 18,
    padding: 18,
    borderRadius: 18,
    backgroundColor: '#12365C',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontStyle: 'italic',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  logoAccent: {
    color: '#78B9E6',
  },
  logoCaption: {
    marginTop: 6,
    color: '#D5E8F7',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 26,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    shadowColor: '#12365C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 4,
  },
  compactCard: {
    maxWidth: 520,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  eyebrow: {
    marginBottom: 10,
    color: '#397EAD',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  compactEyebrow: {
    display: 'none',
  },
  title: {
    color: '#153452',
    fontSize: 30,
    fontWeight: '700',
  },
  compactTitle: {
    marginBottom: 2,
    fontSize: 24,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 28,
    color: '#64788B',
    fontSize: 15,
    lineHeight: 22,
  },
  compactSubtitle: {
    marginTop: 2,
    marginBottom: 10,
    fontSize: 13,
    lineHeight: 18,
  },
  label: {
    marginBottom: 8,
    color: '#263F56',
    fontSize: 14,
    fontWeight: '600',
  },
  compactLabel: {
    marginBottom: 4,
    fontSize: 13,
  },
  input: {
    height: 52,
    marginBottom: 18,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#C9DDED',
    borderRadius: 12,
    backgroundColor: '#F8FBFE',
    color: '#153452',
    fontSize: 15,
  },
  compactInput: {
    height: 42,
    marginBottom: 6,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  dateInput: {
    justifyContent: 'center',
  },
  dateValue: {
    color: '#153452',
    fontSize: 15,
  },
  datePlaceholder: {
    color: '#8A94A6',
    fontSize: 15,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: -8,
    marginBottom: 14,
  },
  forgotPasswordText: {
    color: '#397EAD',
    fontSize: 14,
    fontWeight: '700',
  },
  datePickerContainer: {
    marginBottom: 18,
  },
  primaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    borderRadius: 12,
    backgroundColor: '#12365C',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  compactPrimaryButton: {
    minHeight: 44,
    marginTop: 4,
  },
  disabledButton: {
    opacity: 0.6,
  },
  errorMessage: {
    marginBottom: 14,
    color: '#A22F38',
    fontSize: 14,
    lineHeight: 20,
  },
  successMessage: {
    marginBottom: 14,
    color: '#24734A',
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 24,
  },
  compactFooter: {
    marginTop: 10,
  },
  footerText: {
    color: '#64788B',
    fontSize: 14,
  },
  link: {
    color: '#397EAD',
    fontSize: 14,
    fontWeight: '700',
  },
});
