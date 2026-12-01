import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  keyboardAvoidingView: {
    flex: 1,
    backgroundColor: '#F3F6FB',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 28,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    shadowColor: '#18243A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  eyebrow: {
    marginBottom: 10,
    color: '#5267D8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  title: {
    color: '#172033',
    fontSize: 30,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 28,
    color: '#687386',
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    marginBottom: 8,
    color: '#303B50',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    height: 52,
    marginBottom: 18,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#DDE3ED',
    borderRadius: 12,
    color: '#172033',
    fontSize: 15,
  },
  primaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    borderRadius: 12,
    backgroundColor: '#5267D8',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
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
  footerText: {
    color: '#687386',
    fontSize: 14,
  },
  link: {
    color: '#5267D8',
    fontSize: 14,
    fontWeight: '700',
  },
});
