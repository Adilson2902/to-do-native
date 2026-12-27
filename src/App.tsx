import React, {useCallback, useRef, useState} from 'react';
import {StatusBar, View, Text, ScrollView} from 'react-native';
import {styles} from './styles';
import Header from './Components/Header';
import EmptyList from './Components/EmptyList';
import ItemList from './Components/ItemList';

interface List {
  id: number;
  title: string;
  check: boolean;
}

function App(): JSX.Element {
  const [list, setList] = useState<List[]>([]);

  const listCompleted = list.filter(i => i.check).length;

  const nextId = useRef(1);

  const handleAddList = useCallback((title: string) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const id = nextId.current++;
    setList(current => [...current, {id, title: cleanTitle, check: false}]);
  }, []);

  const handleEdit = useCallback((id: number) => {
    setList(current =>
      current.map(item =>
        item.id === id ? {...item, check: !item.check} : item,
      ),
    );
  }, []);

  const handleDeletedList = useCallback((id: number) => {
    setList(current => current.filter(item => item.id !== id));
  }, []);

  const renderList = useCallback(() => {
    if (list.length > 0) {
      return (
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {list.map(i => {
            return (
              <ItemList
                key={i.id}
                id={i.id}
                title={i.title}
                check={i.check}
                editList={handleEdit}
                removeList={() => handleDeletedList(i.id)}
              />
            );
          })}
        </ScrollView>
      );
    }

    return <EmptyList />;
  }, [handleDeletedList, handleEdit, list]);

  return (
    <>
      <StatusBar backgroundColor="#0D0D0D" />
      <View style={styles.body}>
        <Header handleAddList={handleAddList} />
        <View style={styles.container}>
          <View style={styles.rowContainer}>
            <View style={styles.rowView}>
              <Text style={styles.textCreate}>Criadas</Text>
              <Text style={styles.textNumber}>{list.length}</Text>
            </View>
            <View style={styles.rowView}>
              <Text style={styles.textConcluded}>Concluídas</Text>
              <Text style={styles.textNumber}>{listCompleted}</Text>
            </View>
          </View>
          {renderList()}
        </View>
      </View>
    </>
  );
}

export default App;
