import { SafeAreaView } from 'react-native';
import { auth } from '../../firebaseConfig';
import SemesterExamPanel from '../../components/SemesterExamPanel';

export default function SemesterScreen() {
  const uid = auth.currentUser?.uid;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F1F5F9' }}>
      {uid ? (
        <SemesterExamPanel uid={uid} />
      ) : (
        <></>
      )}
    </SafeAreaView>
  );
}