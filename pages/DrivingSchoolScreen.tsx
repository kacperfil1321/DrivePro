import { Pressable, Text, View } from 'react-native';
import styles from '../styles/UserStyles';

type DrivingSchoolScreenProps = {
  onBack: () => void;
};

export default function DrivingSchoolScreen({ onBack }: DrivingSchoolScreenProps) {
  return (
    <View style={styles.sectionScreen}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹  Wróć</Text>
      </Pressable>
      <Text style={styles.sectionTitle}>Moja szkoła jazdy</Text>
      <View style={styles.placeholderCard}>
        <Text style={styles.placeholderText}>
          Informacje o przypisanej szkole jazdy będą dostępne tutaj.
        </Text>
      </View>
    </View>
  );
}
