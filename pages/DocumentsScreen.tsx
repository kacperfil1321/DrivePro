import { Pressable, Text, View } from 'react-native';
import styles from '../styles/UserStyles';

type DocumentsScreenProps = {
  onBack: () => void;
};

export default function DocumentsScreen({ onBack }: DocumentsScreenProps) {
  return (
    <View style={styles.sectionScreen}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹  Wróć</Text>
      </Pressable>
      <Text style={styles.sectionTitle}>Moje dokumenty</Text>
      <View style={styles.placeholderCard}>
        <Text style={styles.placeholderText}>
          Twoje dokumenty i materiały kursanta będą dostępne tutaj.
        </Text>
      </View>
      <View style={styles.addDocumentButton}>
        <Text style={styles.addDocumentButtonText}>+  Dodaj dokument</Text>
      </View>
    </View>
  );
}
